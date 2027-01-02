using ChronoHook.Contracts;
using ChronoHook.Worker.Activities;
using ChronoHook.Worker.Workflows;
using Temporalio.Extensions.Hosting;

var builder = Host.CreateApplicationBuilder(args);

var temporalHost = builder.Configuration["Temporal:TargetHost"]
    ?? Environment.GetEnvironmentVariable("TEMPORAL_TARGET_HOST")
    ?? "localhost:7233";
var temporalNamespace = builder.Configuration["Temporal:Namespace"]
    ?? Environment.GetEnvironmentVariable("TEMPORAL_NAMESPACE")
    ?? "default";
var encryptionKey = Environment.GetEnvironmentVariable("CHRONOHOOK_ENCRYPTION_KEY");

builder.Services.AddHttpClient("ChronoHookTarget", client =>
{
    client.DefaultRequestHeaders.UserAgent.ParseAdd("ChronoHook-Worker/1.0");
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

builder.Services
    .AddHostedTemporalWorker(ChronoHookConstants.TaskQueue)
    .AddWorkflow<HttpJobWorkflow>()
    .AddWorkflow<SupervisedHttpJobWorkflow>()
    .AddScopedActivities<HttpCallActivities>()
    .AddScopedActivities<AlertActivities>();

var host = builder.Build();
await host.RunAsync();
