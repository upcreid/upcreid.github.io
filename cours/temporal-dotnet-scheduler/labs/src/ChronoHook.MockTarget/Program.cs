using System.Collections.Concurrent;

var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

var history = new ConcurrentQueue<object>();
var flakyCounters = new ConcurrentDictionary<string, int>();

void Record(HttpRequest req, int status, string note)
{
    history.Enqueue(new
    {
        AtUtc = DateTime.UtcNow,
        req.Method,
        Path = req.Path.Value,
        Status = status,
        IdempotencyKey = req.Headers["Idempotency-Key"].ToString(),
        Attempt = req.Headers["X-ChronoHook-Attempt"].ToString(),
        Note = note
    });
    while (history.Count > 100) history.TryDequeue(out _);
}

// 1. Succès immédiat (200 OK)
app.MapMethods("/webhooks/ok", new[] { "GET", "POST", "PUT" }, (HttpRequest req) =>
{
    Record(req, 200, "OK");
    return Results.Ok(new { message = "Webhook exécuté avec succès", at = DateTime.UtcNow });
});

// 2. Endpoint instable : renvoie 503 pendant N essais par Idempotency-Key, puis 200 OK
app.MapMethods("/webhooks/flaky/{failCount:int}", new[] { "GET", "POST" }, (int failCount, HttpRequest req, HttpResponse res) =>
{
    var key = req.Headers["Idempotency-Key"].ToString();
    if (string.IsNullOrEmpty(key)) key = "global";

    var seen = flakyCounters.AddOrUpdate(key, 1, (_, prev) => prev + 1);
    if (seen <= failCount)
    {
        res.Headers.RetryAfter = "2";
        Record(req, 503, $"Échec simulé {seen}/{failCount} (Retry-After: 2s)");
        return Results.StatusCode(503);
    }

    Record(req, 200, $"Succès après {failCount} échecs 503");
    return Results.Ok(new { message = $"Réussi à l'essai #{seen}", idempotencyKey = key });
});

// 3. Erreur cliente permanente (400 Bad Request -> NonRetryable dans ChronoHook)
app.MapMethods("/webhooks/error400", new[] { "GET", "POST" }, (HttpRequest req) =>
{
    Record(req, 400, "Erreur 400 permanente (fail-fast attendu)");
    return Results.BadRequest(new { error = "Payload rejeté par le serveur cible" });
});

// 4. Endpoint lent pour tester StartToCloseTimeout / OverlapPolicy
app.MapMethods("/webhooks/slow/{delayMs:int}", new[] { "GET", "POST" }, async (int delayMs, HttpRequest req, CancellationToken ct) =>
{
    await Task.Delay(Math.Clamp(delayMs, 100, 60_000), ct);
    Record(req, 200, $"Réponse lente après {delayMs} ms");
    return Results.Ok(new { delayedMs = delayMs });
});

// 5. Récepteur d'alertes d'échec (AlertWebhookUrl)
app.MapPost("/webhooks/alert", async (HttpRequest req) =>
{
    using var reader = new StreamReader(req.Body);
    var payload = await reader.ReadToEndAsync();
    Record(req, 200, $"ALERTE REÇUE : {payload}");
    return Results.Ok(new { received = true });
});

// 6. Inspecter tous les appels reçus
app.MapGet("/history", () => Results.Ok(history.Reverse().ToList()));

app.Run();
