using System.Net.Http.Json;
using ChronoHook.Contracts;
using Microsoft.Extensions.Logging;
using Temporalio.Activities;

namespace ChronoHook.Worker.Activities;

public sealed class AlertActivities(
    IHttpClientFactory httpClientFactory,
    ILogger<AlertActivities> logger)
{
    [Activity(ChronoHookConstants.SendFailureAlertActivityName)]
    public async Task SendFailureAlertAsync(string webhookUrl, JobFailureAlert alert)
    {
        var ct = ActivityExecutionContext.Current.CancellationToken;
        logger.LogWarning(
            "Envoi d'une alerte d'échec pour le job {JobId} vers {WebhookUrl}",
            alert.JobId, webhookUrl);

        var client = httpClientFactory.CreateClient("ChronoHookTarget");
        using var response = await client.PostAsJsonAsync(webhookUrl, alert, ct);
        response.EnsureSuccessStatusCode();
    }
}
