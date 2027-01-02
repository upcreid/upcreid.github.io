using ChronoHook.Contracts;
using ChronoHook.Worker.Workflows;
using Temporalio.Activities;
using Temporalio.Client;
using Temporalio.Exceptions;
using Temporalio.Testing;
using Temporalio.Worker;
using Xunit;

namespace ChronoHook.Tests;

public sealed class HttpJobWorkflowTests
{
    [Fact]
    public async Task HttpJobWorkflow_RetriesTransient503_ThenSucceeds_WithTimeSkipping()
    {
        await using var env = await WorkflowEnvironment.StartTimeSkippingAsync();
        var attempts = 0;

        [Activity(ChronoHookConstants.ExecuteHttpCallActivityName)]
        Task<HttpExecutionResult> FlakyHttpCall(ScheduledHttpJob job)
        {
            attempts++;
            if (attempts < 3)
            {
                throw new ApplicationFailureException("HTTP 503", "HttpTransientError", nonRetryable: false);
            }
            return Task.FromResult(new HttpExecutionResult(200, true, 35, attempts, "ok"));
        }

        using var worker = new TemporalWorker(
            env.Client,
            new TemporalWorkerOptions("test-queue-retry")
                .AddWorkflow<HttpJobWorkflow>()
                .AddActivity(FlakyHttpCall));

        await worker.ExecuteAsync(async () =>
        {
            var job = new ScheduledHttpJob("flaky-job", "https://example.test/flaky", MaxAttempts: 5);
            var result = await env.Client.ExecuteWorkflowAsync(
                (HttpJobWorkflow wf) => wf.RunAsync(job),
                new WorkflowOptions("wf-flaky-1", "test-queue-retry"));

            Assert.True(result.IsSuccess);
            Assert.Equal(200, result.StatusCode);
            Assert.Equal(3, attempts);
        });
    }

    [Fact]
    public async Task HttpJobWorkflow_FailsFastOn400_AndSendsFailureAlert()
    {
        await using var env = await WorkflowEnvironment.StartTimeSkippingAsync();
        var httpCalls = 0;
        JobFailureAlert? capturedAlert = null;

        [Activity(ChronoHookConstants.ExecuteHttpCallActivityName)]
        Task<HttpExecutionResult> Permanent400(ScheduledHttpJob job)
        {
            httpCalls++;
            throw new ApplicationFailureException("HTTP 400 Bad Request", "HttpClientError", nonRetryable: true);
        }

        [Activity(ChronoHookConstants.SendFailureAlertActivityName)]
        Task CaptureAlert(string webhookUrl, JobFailureAlert alert)
        {
            capturedAlert = alert;
            return Task.CompletedTask;
        }

        using var worker = new TemporalWorker(
            env.Client,
            new TemporalWorkerOptions("test-queue-alert")
                .AddWorkflow<HttpJobWorkflow>()
                .AddActivity(Permanent400)
                .AddActivity(CaptureAlert));

        await worker.ExecuteAsync(async () =>
        {
            var job = new ScheduledHttpJob(
                JobId: "bad-payload-job",
                Url: "https://example.test/error400",
                MaxAttempts: 5,
                AlertWebhookUrl: "https://example.test/alert");

            await Assert.ThrowsAsync<WorkflowFailedException>(() =>
                env.Client.ExecuteWorkflowAsync(
                    (HttpJobWorkflow wf) => wf.RunAsync(job),
                    new WorkflowOptions("wf-alert-1", "test-queue-alert")));

            Assert.Equal(1, httpCalls); // Aucun retry grâce à nonRetryable: true
            Assert.NotNull(capturedAlert);
            Assert.Equal("bad-payload-job", capturedAlert!.JobId);
        });
    }

    [Fact]
    public async Task SupervisedHttpJobWorkflow_SupportsQueryUpdateAndSignal()
    {
        await using var env = await WorkflowEnvironment.StartTimeSkippingAsync();
        string? calledUrl = null;

        [Activity(ChronoHookConstants.ExecuteHttpCallActivityName)]
        Task<HttpExecutionResult> RecordCall(ScheduledHttpJob job)
        {
            calledUrl = job.Url;
            return Task.FromResult(new HttpExecutionResult(200, true, 12, 1, "approved"));
        }

        using var worker = new TemporalWorker(
            env.Client,
            new TemporalWorkerOptions("test-queue-supervised")
                .AddWorkflow<SupervisedHttpJobWorkflow>()
                .AddActivity(RecordCall));

        await worker.ExecuteAsync(async () =>
        {
            var job = new ScheduledHttpJob("supervised-1", "https://primary.test/run");
            var handle = await env.Client.StartWorkflowAsync(
                (SupervisedHttpJobWorkflow wf) => wf.RunAsync(job, true),
                new WorkflowOptions("wf-supervised-1", "test-queue-supervised"));

            // 1. Query en direct
            var initialStatus = await handle.QueryAsync(wf => wf.GetStatus());
            Assert.Equal("WaitingForApproval", initialStatus.Phase);
            Assert.False(initialStatus.Approved);

            // 2. Update rejeté par le [WorkflowUpdateValidator]
            await Assert.ThrowsAsync<WorkflowUpdateFailedException>(() =>
                handle.ExecuteUpdateAsync(wf => wf.OverrideTargetUrlAsync("not-a-url")));

            // 3. Update valide accepté avec confirmation synchrone
            var msg = await handle.ExecuteUpdateAsync(
                wf => wf.OverrideTargetUrlAsync("https://backup.test/run"));
            Assert.Contains("https://backup.test/run", msg);

            // 4. Signal d'approbation -> débloque le Workflow
            await handle.SignalAsync(wf => wf.ApproveAsync());

            var result = await handle.GetResultAsync();
            Assert.True(result.IsSuccess);
            Assert.Equal("https://backup.test/run", calledUrl);
        });
    }
}
