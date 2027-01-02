using System.Collections.Concurrent;
using System.Diagnostics;
using OpenTelemetry.Metrics;
using PulseShop.Api;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddSingleton<PulseShopMetrics>();
builder.Services.AddOpenTelemetry()
    .WithMetrics(metrics => metrics
        .AddMeter(PulseShopMetrics.MeterName)
        .AddAspNetCoreInstrumentation()
        .AddRuntimeInstrumentation()
        .AddView(
            instrumentName: "pulseshop_http_request_duration",
            new ExplicitBucketHistogramConfiguration
            {
                // Bornes alignées sur le SLO (0.25 s) pour un calcul exact de conformité
                Boundaries = new[] { 0.025, 0.05, 0.1, 0.25, 0.5, 1.0, 2.5, 5.0 }
            })
        .AddPrometheusExporter());

var app = builder.Build();

var metrics = app.Services.GetRequiredService<PulseShopMetrics>();

// État de chaos injectable à chaud via HTTP pour déclencher les alertes Prometheus/Alertmanager
double chaosErrorRate = 0.0;
int chaosExtraLatencyMs = 0;
var receivedAlerts = new ConcurrentQueue<object>();

// Middleware d'instrumentation RED sur les routes métier (normalisé par route template !)
app.Use(async (context, next) =>
{
    var path = context.Request.Path.Value ?? "/";
    if (path.StartsWith("/metrics") || path.StartsWith("/chaos") || path.StartsWith("/alerts") || path == "/health")
    {
        await next();
        return;
    }

    var routeTemplate = path switch
    {
        var p when p.StartsWith("/catalog") => "/catalog",
        var p when p.StartsWith("/orders") => "/orders",
        var p when p.StartsWith("/checkout") => "/checkout",
        _ => "/other"
    };

    var sw = Stopwatch.StartNew();
    try
    {
        await next();
    }
    finally
    {
        sw.Stop();
        var tags = new TagList
        {
            { "method", context.Request.Method },
            { "route", routeTemplate },
            { "status_code", context.Response.StatusCode.ToString() }
        };
        metrics.HttpRequestsTotal.Add(1, tags);
        metrics.HttpRequestDurationSeconds.Record(
            sw.Elapsed.TotalSeconds,
            new TagList
            {
                { "method", context.Request.Method },
                { "route", routeTemplate }
            });
    }
});

app.MapGet("/health", () => Results.Ok(new
{
    status = "ok",
    chaosErrorRate,
    chaosExtraLatencyMs
}));

app.MapGet("/catalog", async (CancellationToken ct) =>
{
    var baseDelay = Random.Shared.Next(15, 65);
    await Task.Delay(baseDelay + chaosExtraLatencyMs, ct);
    if (Random.Shared.NextDouble() < chaosErrorRate * 0.4)
        return Results.StatusCode(500);

    return Results.Ok(new { items = 42, latencyMs = baseDelay + chaosExtraLatencyMs });
});

app.MapPost("/orders", async (CancellationToken ct) =>
{
    metrics.OrdersInFlight.Add(1);
    try
    {
        var baseDelay = Random.Shared.Next(35, 160);
        await Task.Delay(baseDelay + chaosExtraLatencyMs, ct);

        if (Random.Shared.NextDouble() < chaosErrorRate)
        {
            metrics.OrdersCreatedTotal.Add(1, new TagList
            {
                { "payment_method", "card" },
                { "outcome", "failed" }
            });
            return Results.StatusCode(500);
        }

        var method = Random.Shared.NextDouble() < 0.7 ? "card" : "apple_pay";
        metrics.OrdersCreatedTotal.Add(1, new TagList
        {
            { "payment_method", method },
            { "outcome", "success" }
        });
        return Results.Created("/orders/1", new { orderId = Guid.NewGuid(), paymentMethod = method });
    }
    finally
    {
        metrics.OrdersInFlight.Add(-1);
    }
});

app.MapPost("/checkout", async (CancellationToken ct) =>
{
    metrics.OrdersInFlight.Add(1);
    try
    {
        var baseDelay = Random.Shared.Next(60, 220);
        await Task.Delay(baseDelay + chaosExtraLatencyMs, ct);

        if (Random.Shared.NextDouble() < chaosErrorRate)
            return Results.StatusCode(503);

        return Results.Ok(new { paid = true });
    }
    finally
    {
        metrics.OrdersInFlight.Add(-1);
    }
});

// Endpoints de Chaos Engineering (ex. POST /chaos/errors?rate=0.25 ou POST /chaos/latency?ms=700)
app.MapPost("/chaos/errors", (double rate) =>
{
    chaosErrorRate = Math.Clamp(rate, 0.0, 1.0);
    return Results.Ok(new { chaosErrorRate, message = $"Taux d'erreur injecté : {chaosErrorRate:P0}" });
});

app.MapPost("/chaos/latency", (int ms) =>
{
    chaosExtraLatencyMs = Math.Clamp(ms, 0, 5000);
    return Results.Ok(new { chaosExtraLatencyMs, message = $"Latence supplémentaire injectée : +{chaosExtraLatencyMs} ms" });
});

app.MapPost("/chaos/reset", () =>
{
    chaosErrorRate = 0.0;
    chaosExtraLatencyMs = 0;
    return Results.Ok(new { chaosErrorRate, chaosExtraLatencyMs, message = "Chaos réinitialisé." });
});

// Récepteurs Webhook pour observer les notifications envoyées par Alertmanager
app.MapPost("/alerts/{channel}", async (string channel, HttpRequest req) =>
{
    using var reader = new StreamReader(req.Body);
    var raw = await reader.ReadToEndAsync();
    receivedAlerts.Enqueue(new { AtUtc = DateTime.UtcNow, Channel = channel, Payload = raw });
    while (receivedAlerts.Count > 50) receivedAlerts.TryDequeue(out _);
    return Results.Ok(new { received = true, channel });
});

app.MapGet("/alerts/received", () => Results.Ok(receivedAlerts.Reverse().ToList()));

// Endpoint Prometheus /metrics
app.MapPrometheusScrapingEndpoint("/metrics");

app.Run();
