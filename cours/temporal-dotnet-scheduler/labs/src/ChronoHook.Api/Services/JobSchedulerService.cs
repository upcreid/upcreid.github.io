using ChronoHook.Contracts;
using Temporalio.Api.Enums.V1;
using Temporalio.Client;
using Temporalio.Client.Schedules;

namespace ChronoHook.Api.Services;

public sealed class JobSchedulerService(ITemporalClient client)
{
    public static string ToScheduleId(string jobId) => $"chronohook-{jobId}";

    public async Task<string> CreateJobAsync(CreateJobRequest req)
    {
        var job = new ScheduledHttpJob(
            JobId: req.JobId,
            Url: req.Url,
            Method: req.Method.ToUpperInvariant(),
            Headers: req.Headers,
            Body: req.Body,
            TimeoutSeconds: req.TimeoutSeconds,
            MaxAttempts: req.MaxAttempts,
            AlertWebhookUrl: req.AlertWebhookUrl);

        var schedule = new Schedule(
            Action: ScheduleActionStartWorkflow.Create(
                ChronoHookConstants.HttpJobWorkflowName,
                new object?[] { job },
                new WorkflowOptions(
                    id: $"job-run-{req.JobId}",
                    taskQueue: ChronoHookConstants.TaskQueue)),
            Spec: new ScheduleSpec
            {
                CronExpressions = new[] { req.CronExpression },
                TimeZoneName = string.IsNullOrWhiteSpace(req.TimeZone) ? "UTC" : req.TimeZone,
                Jitter = TimeSpan.FromSeconds(Math.Max(0, req.JitterSeconds))
            })
        {
            Policy = new SchedulePolicy
            {
                Overlap = req.OverlapPolicy,
                CatchupWindow = TimeSpan.FromMinutes(15),
                PauseOnFailure = req.PauseOnFailure
            },
            State = new ScheduleState
            {
                Paused = req.StartPaused,
                Note = $"{job.Method} {job.Url} ({req.CronExpression})"
            }
        };

        var scheduleId = ToScheduleId(req.JobId);
        await client.CreateScheduleAsync(scheduleId, schedule);
        return scheduleId;
    }

    public async Task<IReadOnlyList<object>> ListJobsAsync()
    {
        var items = new List<object>();
        await foreach (var s in client.ListSchedulesAsync())
        {
            items.Add(new
            {
                ScheduleId = s.Id,
                Paused = s.Schedule?.State?.Paused ?? false,
                Note = s.Schedule?.State?.Note,
                NextRunTimes = s.Info?.NextActionTimes.Take(3).ToList() ?? new List<DateTime>()
            });
        }
        return items;
    }

    public async Task<object> DescribeJobAsync(string jobId)
    {
        var handle = client.GetScheduleHandle(ToScheduleId(jobId));
        var desc = await handle.DescribeAsync();
        return new
        {
            desc.Id,
            Paused = desc.Schedule.State.Paused,
            Note = desc.Schedule.State.Note,
            TimeZone = desc.Schedule.Spec.TimeZoneName,
            Overlap = desc.Schedule.Policy.Overlap.ToString(),
            PauseOnFailure = desc.Schedule.Policy.PauseOnFailure,
            NumActions = desc.Info.NumActions,
            NextRunTimes = desc.Info.NextActionTimes.Take(5).ToList(),
            RecentActions = desc.Info.RecentActions.TakeLast(5).Select(a => new
            {
                a.ScheduledAt,
                a.StartedAt
            }).ToList()
        };
    }

    public async Task UpdateJobAsync(string jobId, UpdateJobRequest req)
    {
        var handle = client.GetScheduleHandle(ToScheduleId(jobId));
        await handle.UpdateAsync(input =>
        {
            var current = input.Description.Schedule;
            if (!string.IsNullOrWhiteSpace(req.CronExpression) ||
                !string.IsNullOrWhiteSpace(req.TimeZone) ||
                req.JitterSeconds.HasValue)
            {
                current = current with
                {
                    Spec = new ScheduleSpec
                    {
                        CronExpressions = !string.IsNullOrWhiteSpace(req.CronExpression)
                            ? new[] { req.CronExpression }
                            : current.Spec.CronExpressions,
                        Calendars = !string.IsNullOrWhiteSpace(req.CronExpression)
                            ? Array.Empty<ScheduleCalendarSpec>()
                            : current.Spec.Calendars,
                        TimeZoneName = req.TimeZone ?? current.Spec.TimeZoneName,
                        Jitter = req.JitterSeconds.HasValue
                            ? TimeSpan.FromSeconds(Math.Max(0, req.JitterSeconds.Value))
                            : current.Spec.Jitter
                    }
                };
            }

            if (current.Action is ScheduleActionStartWorkflow &&
                (!string.IsNullOrWhiteSpace(req.Url) || !string.IsNullOrWhiteSpace(req.Method) ||
                 req.Headers is not null || req.Body is not null || req.TimeoutSeconds.HasValue ||
                 req.MaxAttempts.HasValue || req.AlertWebhookUrl is not null))
            {
                var updatedJob = new ScheduledHttpJob(
                    JobId: jobId,
                    Url: req.Url ?? "http://mock-target:8080/webhooks/ok",
                    Method: (req.Method ?? "POST").ToUpperInvariant(),
                    Headers: req.Headers,
                    Body: req.Body,
                    TimeoutSeconds: req.TimeoutSeconds ?? 30,
                    MaxAttempts: req.MaxAttempts ?? 5,
                    AlertWebhookUrl: req.AlertWebhookUrl);

                current = current with
                {
                    Action = ScheduleActionStartWorkflow.Create(
                        ChronoHookConstants.HttpJobWorkflowName,
                        new object?[] { updatedJob },
                        new WorkflowOptions(
                            id: $"job-run-{jobId}",
                            taskQueue: ChronoHookConstants.TaskQueue)),
                    State = current.State with { Note = $"{updatedJob.Method} {updatedJob.Url}" }
                };
            }

            return new ScheduleUpdate(current);
        });
    }

    public Task PauseJobAsync(string jobId, string? reason) =>
        client.GetScheduleHandle(ToScheduleId(jobId))
            .PauseAsync(note: reason ?? "Mis en pause via ChronoHook API");

    public Task UnpauseJobAsync(string jobId) =>
        client.GetScheduleHandle(ToScheduleId(jobId))
            .UnpauseAsync(note: "Repris via ChronoHook API");

    public Task TriggerJobAsync(string jobId) =>
        client.GetScheduleHandle(ToScheduleId(jobId))
            .TriggerAsync(new() { Overlap = ScheduleOverlapPolicy.AllowAll });

    public Task BackfillJobAsync(string jobId, BackfillJobRequest req) =>
        client.GetScheduleHandle(ToScheduleId(jobId))
            .BackfillAsync(new[]
            {
                new ScheduleBackfill(
                    StartAt: DateTime.SpecifyKind(req.StartAtUtc, DateTimeKind.Utc),
                    EndAt: DateTime.SpecifyKind(req.EndAtUtc, DateTimeKind.Utc),
                    Overlap: req.OverlapPolicy)
            });

    public Task DeleteJobAsync(string jobId) =>
        client.GetScheduleHandle(ToScheduleId(jobId)).DeleteAsync();
}
