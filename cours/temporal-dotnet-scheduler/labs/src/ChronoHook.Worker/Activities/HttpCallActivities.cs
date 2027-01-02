using System.Diagnostics;
using System.Text;
using ChronoHook.Contracts;
using Microsoft.Extensions.Logging;
using Temporalio.Activities;
using Temporalio.Exceptions;

namespace ChronoHook.Worker.Activities;

public sealed class HttpCallActivities(
    IHttpClientFactory httpClientFactory,
    ILogger<HttpCallActivities> logger)
{
    [Activity(ChronoHookConstants.ExecuteHttpCallActivityName)]
    public async Task<HttpExecutionResult> ExecuteHttpCallAsync(ScheduledHttpJob job)
    {
        var ctx = ActivityExecutionContext.Current;
        var attempt = ctx.Info.Attempt;

        logger.LogInformation(
            "Exécution job {JobId} ({Method} {Url}) — essai #{Attempt}",
            job.JobId, job.Method, job.Url, attempt);

        var client = httpClientFactory.CreateClient("ChronoHookTarget");
        using var request = new HttpRequestMessage(new HttpMethod(job.Method), job.Url);

        // Clé d'idempotence constante entre tous les retries d'un même tick, unique pour le tick suivant
        request.Headers.TryAddWithoutValidation(
            "Idempotency-Key", $"{ctx.Info.WorkflowId}:{ctx.Info.ActivityId}");
        request.Headers.TryAddWithoutValidation("X-ChronoHook-JobId", job.JobId);
        request.Headers.TryAddWithoutValidation("X-ChronoHook-Attempt", attempt.ToString());

        if (job.Headers is not null)
        {
            foreach (var (key, value) in job.Headers)
            {
                request.Headers.TryAddWithoutValidation(key, value);
            }
        }

        if (!string.IsNullOrEmpty(job.Body))
        {
            request.Content = new StringContent(job.Body, Encoding.UTF8, "application/json");
        }

        using var timeoutCts = CancellationTokenSource.CreateLinkedTokenSource(ctx.CancellationToken);
        timeoutCts.CancelAfter(TimeSpan.FromSeconds(Math.Max(1, job.TimeoutSeconds)));

        var sw = Stopwatch.StartNew();
        HttpResponseMessage response;
        try
        {
            response = await client.SendAsync(request, timeoutCts.Token);
        }
        catch (OperationCanceledException) when (!ctx.CancellationToken.IsCancellationRequested)
        {
            throw new ApplicationFailureException(
                $"Timeout HTTP après {job.TimeoutSeconds}s sur {job.Url}",
                errorType: "HttpTimeoutError",
                nonRetryable: false);
        }

        using (response)
        {
            sw.Stop();
            var body = await response.Content.ReadAsStringAsync(timeoutCts.Token);
            var snippet = body.Length > 256 ? body[..256] : body;
            var status = (int)response.StatusCode;

            if (!response.IsSuccessStatusCode)
            {
                // 5xx, 408 Request Timeout et 429 Too Many Requests : erreurs transitoires -> retryable
                if (status >= 500 || status is 408 or 429)
                {
                    TimeSpan? retryAfter = response.Headers.RetryAfter?.Delta
                        ?? (response.Headers.RetryAfter?.Date is { } retryDate
                            ? retryDate - DateTimeOffset.UtcNow
                            : null);

                    if (retryAfter is { TotalSeconds: <= 0 })
                    {
                        retryAfter = null;
                    }

                    throw new ApplicationFailureException(
                        $"Erreur HTTP transitoire {status} sur {job.Url} : {snippet}",
                        errorType: "HttpTransientError",
                        nonRetryable: false,
                        nextRetryDelay: retryAfter);
                }

                // Autres 4xx (400, 401, 403, 404, 422) : erreurs permanentes -> fail-fast immédiat
                throw new ApplicationFailureException(
                    $"Erreur HTTP permanente {status} sur {job.Url} : {snippet}",
                    errorType: "HttpClientError",
                    nonRetryable: true);
            }

            return new HttpExecutionResult(
                StatusCode: status,
                IsSuccess: true,
                DurationMs: sw.ElapsedMilliseconds,
                Attempt: attempt,
                ResponseSnippet: snippet);
        }
    }
}
