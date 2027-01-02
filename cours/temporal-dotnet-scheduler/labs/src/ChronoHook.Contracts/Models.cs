using Temporalio.Api.Enums.V1;

namespace ChronoHook.Contracts;

public static class ChronoHookConstants
{
    public const string TaskQueue = "chronohook-jobs";
    public const string HttpJobWorkflowName = "HttpJobWorkflow";
    public const string SupervisedHttpJobWorkflowName = "SupervisedHttpJobWorkflow";
    public const string ExecuteHttpCallActivityName = "ExecuteHttpCall";
    public const string SendFailureAlertActivityName = "SendFailureAlert";
}

/// <summary>
/// Contrat DTO unique passé au Workflow et à l'Activity d'appel HTTP.
/// Ajouter une propriété optionnelle reste rétrocompatible avec les Event Histories JSON existantes.
/// </summary>
public sealed record ScheduledHttpJob(
    string JobId,
    string Url,
    string Method = "POST",
    Dictionary<string, string>? Headers = null,
    string? Body = null,
    int TimeoutSeconds = 30,
    int MaxAttempts = 5,
    string? AlertWebhookUrl = null);

public sealed record HttpExecutionResult(
    int StatusCode,
    bool IsSuccess,
    long DurationMs,
    int Attempt,
    string? ResponseSnippet = null);

public sealed record JobFailureAlert(
    string JobId,
    string Url,
    string ErrorMessage,
    DateTime FailedAtUtc);

public sealed record JobLiveStatus(
    string Phase,
    string TargetUrl,
    bool Approved);

public sealed record CreateJobRequest(
    string JobId,
    string CronExpression,
    string Url,
    string Method = "POST",
    Dictionary<string, string>? Headers = null,
    string? Body = null,
    string TimeZone = "UTC",
    int JitterSeconds = 5,
    int TimeoutSeconds = 30,
    int MaxAttempts = 5,
    string? AlertWebhookUrl = null,
    ScheduleOverlapPolicy OverlapPolicy = ScheduleOverlapPolicy.Skip,
    bool PauseOnFailure = false,
    bool StartPaused = false);

public sealed record UpdateJobRequest(
    string? CronExpression = null,
    string? Url = null,
    string? Method = null,
    Dictionary<string, string>? Headers = null,
    string? Body = null,
    string? TimeZone = null,
    int? JitterSeconds = null,
    int? TimeoutSeconds = null,
    int? MaxAttempts = null,
    string? AlertWebhookUrl = null);

public sealed record PauseJobRequest(string? Reason = null);

public sealed record BackfillJobRequest(
    DateTime StartAtUtc,
    DateTime EndAtUtc,
    ScheduleOverlapPolicy OverlapPolicy = ScheduleOverlapPolicy.BufferAll);
