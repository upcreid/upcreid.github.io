using ChronoHook.Worker.Activities;
using Temporalio.Exceptions;
using Temporalio.Workflows;

namespace ChronoHook.Worker.Workflows;

/// <summary>
/// Démonstration du pattern Saga (chapitre 9.1) : empile les compensations idempotentes
/// et les exécute en ordre inverse (LIFO) avec CancellationToken.None en cas d'échec ou d'annulation.
/// </summary>
[Workflow("SagaHttpJobWorkflow")]
public sealed class SagaHttpJobWorkflow
{
    [WorkflowRun]
    public async Task<string> RunAsync(string jobId)
    {
        var stepOpts = new ActivityOptions
        {
            StartToCloseTimeout = TimeSpan.FromSeconds(15),
            RetryPolicy = new() { MaximumAttempts = 1 }
        };

        var compOpts = new ActivityOptions
        {
            StartToCloseTimeout = TimeSpan.FromSeconds(15),
            CancellationToken = CancellationToken.None
        };

        var compensations = new Stack<Func<Task>>();

        try
        {
            var lockId = await Workflow.ExecuteActivityAsync(
                (PartnerSagaActivities a) => a.AcquireLockAsync(jobId), stepOpts);
            compensations.Push(() => Workflow.ExecuteActivityAsync(
                (PartnerSagaActivities a) => a.ReleaseLockAsync(lockId), compOpts));

            var batchId = await Workflow.ExecuteActivityAsync(
                (PartnerSagaActivities a) => a.ProcessBatchAsync(lockId), stepOpts);
            compensations.Push(() => Workflow.ExecuteActivityAsync(
                (PartnerSagaActivities a) => a.RollbackBatchAsync(batchId), compOpts));

            await Workflow.ExecuteActivityAsync(
                (PartnerSagaActivities a) => a.PublishReportAsync(batchId), stepOpts);

            return $"Published:{batchId}";
        }
        catch (Exception ex) when (ex is ActivityFailureException || TemporalException.IsCanceledException(ex))
        {
            while (compensations.TryPop(out var compensate))
            {
                await compensate();
            }
            throw;
        }
    }
}

[Workflow("AsyncCallbackJobWorkflow")]
public sealed class AsyncCallbackJobWorkflow
{
    [WorkflowRun]
    public Task<string> RunAsync(string jobId) =>
        Workflow.ExecuteActivityAsync(
            (AsyncCallbackActivities a) => a.DispatchAsyncWebhookAsync(jobId),
            new ActivityOptions { StartToCloseTimeout = TimeSpan.FromMinutes(5) });
}
