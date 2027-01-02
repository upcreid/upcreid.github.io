using Temporalio.Activities;
using Temporalio.Exceptions;

namespace ChronoHook.Worker.Activities;

public sealed class PartnerSagaActivities
{
    [Activity("AcquirePartnerLock")]
    public Task<string> AcquireLockAsync(string jobId) =>
        Task.FromResult($"lock-{jobId}");

    [Activity("ReleasePartnerLock")]
    public Task ReleaseLockAsync(string lockId) => Task.CompletedTask;

    [Activity("ProcessPartnerBatch")]
    public Task<string> ProcessBatchAsync(string lockId) =>
        Task.FromResult($"batch-{lockId}");

    [Activity("RollbackPartnerBatch")]
    public Task RollbackBatchAsync(string batchId) => Task.CompletedTask;

    [Activity("PublishPartnerReport")]
    public Task PublishReportAsync(string batchId) => Task.CompletedTask;
}

/// <summary>
/// Exemple pédagogique du chapitre 9.3 : AsyncActivityCompletion.
/// L'Activity capture son TaskToken, le transmet à un système externe puis lève CompleteAsyncException
/// pour libérer immédiatement le Worker.
/// </summary>
public sealed class AsyncCallbackActivities(Action<byte[]> onTokenIssued)
{
    [Activity("DispatchAsyncWebhook")]
    public Task<string> DispatchAsyncWebhookAsync(string jobId)
    {
        var token = ActivityExecutionContext.Current.Info.TaskToken;
        onTokenIssued(token);
        throw new CompleteAsyncException();
    }
}
