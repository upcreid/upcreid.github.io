using ChronoHook.Contracts;
using ChronoHook.Worker.Activities;
using Microsoft.Extensions.Logging;
using Temporalio.Common;
using Temporalio.Exceptions;
using Temporalio.Workflows;

namespace ChronoHook.Worker.Workflows;

[Workflow(ChronoHookConstants.HttpJobWorkflowName)]
public sealed class HttpJobWorkflow
{
    [WorkflowRun]
    public async Task<HttpExecutionResult> RunAsync(ScheduledHttpJob job)
    {
        Workflow.Logger.LogInformation(
            "Démarrage du job HTTP {JobId} ({Method} {Url})",
            job.JobId, job.Method, job.Url);

        var httpOptions = new ActivityOptions
        {
            StartToCloseTimeout = TimeSpan.FromSeconds(Math.Max(5, job.TimeoutSeconds + 5)),
            RetryPolicy = new RetryPolicy
            {
                InitialInterval = TimeSpan.FromSeconds(2),
                BackoffCoefficient = 2.0f,
                MaximumInterval = TimeSpan.FromMinutes(1),
                MaximumAttempts = Math.Max(1, job.MaxAttempts),
                NonRetryableErrorTypes = new[] { "HttpClientError" }
            }
        };

        try
        {
            var result = await Workflow.ExecuteActivityAsync(
                (HttpCallActivities act) => act.ExecuteHttpCallAsync(job),
                httpOptions);

            Workflow.Logger.LogInformation(
                "Job {JobId} réussi : HTTP {Status} en {DurationMs} ms (essai #{Attempt})",
                job.JobId, result.StatusCode, result.DurationMs, result.Attempt);

            return result;
        }
        catch (ActivityFailureException ex)
        {
            if (!string.IsNullOrWhiteSpace(job.AlertWebhookUrl))
            {
                var alert = new JobFailureAlert(
                    JobId: job.JobId,
                    Url: job.Url,
                    ErrorMessage: ex.InnerException?.Message ?? ex.Message,
                    FailedAtUtc: Workflow.UtcNow);

                await Workflow.ExecuteActivityAsync(
                    (AlertActivities act) => act.SendFailureAlertAsync(job.AlertWebhookUrl, alert),
                    new ActivityOptions
                    {
                        StartToCloseTimeout = TimeSpan.FromSeconds(15),
                        RetryPolicy = new RetryPolicy
                        {
                            InitialInterval = TimeSpan.FromSeconds(1),
                            MaximumAttempts = 3
                        }
                    });
            }

            throw;
        }
    }
}
