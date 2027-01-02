using System.Text.Json.Serialization;
using ChronoHook.Api.Services;
using ChronoHook.Contracts;
using Temporalio.Exceptions;
using Temporalio.Extensions.Hosting;

var builder = WebApplication.CreateBuilder(args);

var temporalHost = builder.Configuration["Temporal:TargetHost"]
    ?? Environment.GetEnvironmentVariable("TEMPORAL_TARGET_HOST")
    ?? "localhost:7233";
var temporalNamespace = builder.Configuration["Temporal:Namespace"]
    ?? Environment.GetEnvironmentVariable("TEMPORAL_NAMESPACE")
    ?? "default";
var encryptionKey = Environment.GetEnvironmentVariable("CHRONOHOOK_ENCRYPTION_KEY");

builder.Services.ConfigureHttpJsonOptions(opts =>
{
    opts.SerializerOptions.Converters.Add(new JsonStringEnumConverter());
});

builder.Services.AddTemporalClient(options =>
{
    options.TargetHost = temporalHost;
    options.Namespace = temporalNamespace;
    if (AesGcmPayloadCodec.TryCreateDataConverter(encryptionKey) is { } converter)
    {
        options.DataConverter = converter;
    }
});

builder.Services.AddSingleton<JobSchedulerService>();

var app = builder.Build();

app.MapGet("/health", () => Results.Ok(new { status = "ok", temporalHost, temporalNamespace }));

app.MapPost("/jobs", async (CreateJobRequest req, JobSchedulerService scheduler) =>
{
    if (string.IsNullOrWhiteSpace(req.JobId) || string.IsNullOrWhiteSpace(req.CronExpression))
        return Results.BadRequest(new { error = "JobId et CronExpression sont obligatoires." });

    if (!Uri.TryCreate(req.Url, UriKind.Absolute, out var uri) ||
        (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps))
        return Results.BadRequest(new { error = "L'URL cible doit être une URL HTTP ou HTTPS valide." });

    try
    {
        var scheduleId = await scheduler.CreateJobAsync(req);
        return Results.Created($"/jobs/{req.JobId}", new { jobId = req.JobId, scheduleId });
    }
    catch (ScheduleAlreadyRunningException)
    {
        return Results.Conflict(new { error = $"Le job '{req.JobId}' existe déjà." });
    }
    catch (RpcException ex)
    {
        return Results.BadRequest(new { error = ex.Message });
    }
});

app.MapGet("/jobs", async (JobSchedulerService scheduler) =>
    Results.Ok(await scheduler.ListJobsAsync()));

app.MapGet("/jobs/{jobId}", async (string jobId, JobSchedulerService scheduler) =>
{
    try
    {
        return Results.Ok(await scheduler.DescribeJobAsync(jobId));
    }
    catch (RpcException ex) when (ex.Code == RpcException.StatusCode.NotFound)
    {
        return Results.NotFound(new { error = $"Job '{jobId}' introuvable." });
    }
});

app.MapPatch("/jobs/{jobId}", async (string jobId, UpdateJobRequest req, JobSchedulerService scheduler) =>
{
    try
    {
        await scheduler.UpdateJobAsync(jobId, req);
        return Results.NoContent();
    }
    catch (RpcException ex) when (ex.Code == RpcException.StatusCode.NotFound)
    {
        return Results.NotFound(new { error = $"Job '{jobId}' introuvable." });
    }
});

app.MapPost("/jobs/{jobId}/pause", async (string jobId, PauseJobRequest? req, JobSchedulerService scheduler) =>
{
    await scheduler.PauseJobAsync(jobId, req?.Reason);
    return Results.NoContent();
});

app.MapPost("/jobs/{jobId}/unpause", async (string jobId, JobSchedulerService scheduler) =>
{
    await scheduler.UnpauseJobAsync(jobId);
    return Results.NoContent();
});

app.MapPost("/jobs/{jobId}/trigger", async (string jobId, JobSchedulerService scheduler) =>
{
    await scheduler.TriggerJobAsync(jobId);
    return Results.Accepted();
});

app.MapPost("/jobs/{jobId}/backfill", async (string jobId, BackfillJobRequest req, JobSchedulerService scheduler) =>
{
    await scheduler.BackfillJobAsync(jobId, req);
    return Results.Accepted();
});

app.MapDelete("/jobs/{jobId}", async (string jobId, JobSchedulerService scheduler) =>
{
    await scheduler.DeleteJobAsync(jobId);
    return Results.NoContent();
});

app.Run();
