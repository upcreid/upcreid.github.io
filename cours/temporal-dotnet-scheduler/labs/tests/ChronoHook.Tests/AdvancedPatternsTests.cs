using ChronoHook.Contracts;
using ChronoHook.Worker.Activities;
using ChronoHook.Worker.Workflows;
using Temporalio.Activities;
using Temporalio.Client;
using Temporalio.Common;
using Temporalio.Exceptions;
using Temporalio.Testing;
using Temporalio.Worker;
using Xunit;

namespace ChronoHook.Tests;

public sealed class AdvancedPatternsTests
{
    [Fact]
    public async Task TenantContextInterceptor_PropagatesTenantFromClientToActivity()
    {
        await using var env = await WorkflowEnvironment.StartTimeSkippingAsync();
        string? observedTenantInActivity = null;

        [Activity(ChronoHookConstants.ExecuteHttpCallActivityName)]
        Task<HttpExecutionResult> CaptureTenantActivity(ScheduledHttpJob job)
        {
            observedTenantInActivity = TenantContextInterceptor.CurrentTenant.Value;
            return Task.FromResult(new HttpExecutionResult(200, true, 15, 1, "ok"));
        }

        var interceptor = new TenantContextInterceptor();
        var clientWithInterceptor = new TemporalClient(
            env.Client.Connection,
            new TemporalClientOptions
            {
                Namespace = env.Client.Options.Namespace,
                Interceptors = new[] { interceptor }
            });

        using var worker = new TemporalWorker(
            clientWithInterceptor,
            new TemporalWorkerOptions("test-queue-interceptor")
            {
                Interceptors = new[] { interceptor }
            }
                .AddWorkflow<HttpJobWorkflow>()
                .AddActivity(CaptureTenantActivity));

        await worker.ExecuteAsync(async () =>
        {
            TenantContextInterceptor.CurrentTenant.Value = "tenant-acme-eu";
            try
            {
                var job = new ScheduledHttpJob("tenant-job", "https://example.test/ok");
                var res = await clientWithInterceptor.ExecuteWorkflowAsync(
                    (HttpJobWorkflow wf) => wf.RunAsync(job),
                    new WorkflowOptions("wf-tenant-1", "test-queue-interceptor"));

                Assert.True(res.IsSuccess);
                Assert.Equal("tenant-acme-eu", observedTenantInActivity);
            }
            finally
            {
                TenantContextInterceptor.CurrentTenant.Value = null;
            }
        });
    }

    [Fact]
    public async Task SagaHttpJobWorkflow_CompensatesInReverseOrder_WhenPublishFails()
    {
        await using var env = await WorkflowEnvironment.StartTimeSkippingAsync();
        var executedSteps = new List<string>();

        [Activity("AcquirePartnerLock")]
        Task<string> Acquire(string jobId) { executedSteps.Add("AcquireLock"); return Task.FromResult("lock-42"); }

        [Activity("ReleasePartnerLock")]
        Task Release(string lockId) { executedSteps.Add($"ReleaseLock:{lockId}"); return Task.CompletedTask; }

        [Activity("ProcessPartnerBatch")]
        Task<string> Process(string lockId) { executedSteps.Add($"ProcessBatch:{lockId}"); return Task.FromResult("batch-99"); }

        [Activity("RollbackPartnerBatch")]
        Task Rollback(string batchId) { executedSteps.Add($"RollbackBatch:{batchId}"); return Task.CompletedTask; }

        [Activity("PublishPartnerReport")]
        Task Publish(string batchId)
        {
            executedSteps.Add("PublishReport:FAIL");
            throw new ApplicationFailureException("Partner publish rejected", nonRetryable: true);
        }

        using var worker = new TemporalWorker(
            env.Client,
            new TemporalWorkerOptions("test-queue-saga")
                .AddWorkflow<SagaHttpJobWorkflow>()
                .AddActivity(Acquire)
                .AddActivity(Release)
                .AddActivity(Process)
                .AddActivity(Rollback)
                .AddActivity(Publish));

        await worker.ExecuteAsync(async () =>
        {
            await Assert.ThrowsAsync<WorkflowFailedException>(() =>
                env.Client.ExecuteWorkflowAsync(
                    (SagaHttpJobWorkflow wf) => wf.RunAsync("job-saga"),
                    new WorkflowOptions("wf-saga-1", "test-queue-saga")));

            Assert.Equal(
                new[]
                {
                    "AcquireLock",
                    "ProcessBatch:lock-42",
                    "PublishReport:FAIL",
                    "RollbackBatch:batch-99",
                    "ReleaseLock:lock-42"
                },
                executedSteps);
        });
    }

    [Fact]
    public async Task AsyncActivityCompletion_CompletesExternallyViaTaskToken()
    {
        await using var env = await WorkflowEnvironment.StartTimeSkippingAsync();
        var tokenTcs = new TaskCompletionSource<byte[]>(TaskCreationOptions.RunContinuationsAsynchronously);
        var asyncActs = new AsyncCallbackActivities(token => tokenTcs.TrySetResult(token));

        using var worker = new TemporalWorker(
            env.Client,
            new TemporalWorkerOptions("test-queue-async-act")
                .AddWorkflow<AsyncCallbackJobWorkflow>()
                .AddAllActivities(asyncActs));

        await worker.ExecuteAsync(async () =>
        {
            var wfHandle = await env.Client.StartWorkflowAsync(
                (AsyncCallbackJobWorkflow wf) => wf.RunAsync("async-job-1"),
                new WorkflowOptions("wf-async-act-1", "test-queue-async-act"));

            // Attend que l'Activity capture le TaskToken et libère le Worker
            var taskToken = await tokenTcs.Task.WaitAsync(TimeSpan.FromSeconds(10));

            // Simule l'arrivée du webhook partenaire 20 min plus tard -> complétion externe !
            var actHandle = env.Client.GetAsyncActivityHandle(taskToken);
            await actHandle.CompleteAsync("PartnerCallback:OK");

            var finalResult = await wfHandle.GetResultAsync();
            Assert.Equal("PartnerCallback:OK", finalResult);
        });
    }

    [Fact]
    public async Task WorkflowReplayer_ReplaysCapturedHttpJobWorkflowHistoryWithoutError()
    {
        await using var env = await WorkflowEnvironment.StartTimeSkippingAsync();

        [Activity(ChronoHookConstants.ExecuteHttpCallActivityName)]
        Task<HttpExecutionResult> OkCall(ScheduledHttpJob job) =>
            Task.FromResult(new HttpExecutionResult(200, true, 18, 1, "ok"));

        using var worker = new TemporalWorker(
            env.Client,
            new TemporalWorkerOptions("test-queue-replay")
                .AddWorkflow<HttpJobWorkflow>()
                .AddActivity(OkCall));

        string capturedJson = string.Empty;

        await worker.ExecuteAsync(async () =>
        {
            var replayJob = new ScheduledHttpJob("replay-job", "https://example.test/ok");
            var handle = await env.Client.StartWorkflowAsync(
                (HttpJobWorkflow wf) => wf.RunAsync(replayJob),
                new WorkflowOptions("wf-replay-source", "test-queue-replay"));

            var res = await handle.GetResultAsync();
            Assert.True(res.IsSuccess);

            var history = await handle.FetchHistoryAsync();
            capturedJson = history.ToJson();
        });

        // Rejoue l'Event History JSON capturée 100 % en mémoire sans serveur via WorkflowReplayer
        var replayer = new WorkflowReplayer(
            new WorkflowReplayerOptions().AddWorkflow<HttpJobWorkflow>());
        var parsedHistory = WorkflowHistory.FromJson("wf-replay-source", capturedJson);

        await replayer.ReplayWorkflowAsync(parsedHistory);
    }
}
