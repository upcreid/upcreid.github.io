using ChronoHook.Contracts;
using ChronoHook.Worker.Activities;
using Temporalio.Exceptions;
using Temporalio.Workflows;

namespace ChronoHook.Worker.Workflows;

/// <summary>
/// Exemple pédagogique du chapitre 5.2 illustrant [WorkflowQuery], [WorkflowSignal],
/// [WorkflowUpdate] et [WorkflowUpdateValidator] sur un job HTTP supervisé.
/// </summary>
[Workflow(ChronoHookConstants.SupervisedHttpJobWorkflowName)]
public sealed class SupervisedHttpJobWorkflow
{
    private string _phase = "Initializing";
    private string _targetUrl = string.Empty;
    private bool _approved;

    [WorkflowRun]
    public async Task<HttpExecutionResult> RunAsync(ScheduledHttpJob job, bool requireApproval)
    {
        _targetUrl = job.Url;

        if (requireApproval)
        {
            _phase = "WaitingForApproval";
            var approvedInTime = await Workflow.WaitConditionAsync(
                () => _approved,
                TimeSpan.FromHours(2));

            if (!approvedInTime)
            {
                _phase = "TimedOut";
                throw new ApplicationFailureException(
                    "Approbation humaine expirée après 2 heures.",
                    errorType: "ApprovalTimeout",
                    nonRetryable: true);
            }
        }

        _phase = "ExecutingHttpCall";
        var effectiveJob = job with { Url = _targetUrl };
        var result = await Workflow.ExecuteActivityAsync(
            (HttpCallActivities act) => act.ExecuteHttpCallAsync(effectiveJob),
            new ActivityOptions
            {
                StartToCloseTimeout = TimeSpan.FromSeconds(Math.Max(5, job.TimeoutSeconds + 5)),
                RetryPolicy = new() { MaximumAttempts = Math.Max(1, job.MaxAttempts) }
            });

        _phase = "Completed";
        return result;
    }

    [WorkflowQuery]
    public JobLiveStatus GetStatus() => new(_phase, _targetUrl, _approved);

    [WorkflowSignal]
    public Task ApproveAsync()
    {
        _approved = true;
        return Task.CompletedTask;
    }

    [WorkflowUpdate]
    public Task<string> OverrideTargetUrlAsync(string newUrl)
    {
        _targetUrl = newUrl;
        return Task.FromResult($"URL cible mise à jour vers {_targetUrl}");
    }

    [WorkflowUpdateValidator(nameof(OverrideTargetUrlAsync))]
    public void ValidateOverrideTargetUrl(string newUrl)
    {
        if (!Uri.TryCreate(newUrl, UriKind.Absolute, out var uri) ||
            (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps))
        {
            throw new ApplicationFailureException("URL HTTP/HTTPS invalide.");
        }
    }
}
