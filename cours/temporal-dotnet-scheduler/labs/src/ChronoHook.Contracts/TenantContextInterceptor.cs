using Temporalio.Api.Common.V1;
using Temporalio.Client.Interceptors;
using Temporalio.Converters;
using Temporalio.Worker.Interceptors;
using Temporalio.Workflows;

namespace ChronoHook.Contracts;

/// <summary>
/// Intercepteur Client + Worker propageant de façon transparente un TenantId
/// dans les Headers Temporal (Client -> Workflow -> Activity).
/// </summary>
public sealed class TenantContextInterceptor : IClientInterceptor, IWorkerInterceptor
{
    public const string HeaderKey = "x-chronohook-tenant";
    public static readonly AsyncLocal<string?> CurrentTenant = new();

    public ClientOutboundInterceptor InterceptClient(ClientOutboundInterceptor next) =>
        new ClientOutbound(next);

    public WorkflowInboundInterceptor InterceptWorkflow(WorkflowInboundInterceptor next) =>
        new WorkflowInbound(next);

    public ActivityInboundInterceptor InterceptActivity(ActivityInboundInterceptor next) =>
        new ActivityInbound(next);

    private static void InjectTenantHeader(IDictionary<string, Payload>? headers, string? tenant)
    {
        if (headers is null || string.IsNullOrWhiteSpace(tenant)) return;
        headers[HeaderKey] = DataConverter.Default.PayloadConverter.ToPayload(tenant);
    }

    private static string? ExtractTenantHeader(IReadOnlyDictionary<string, Payload>? headers)
    {
        if (headers is null || !headers.TryGetValue(HeaderKey, out var payload)) return null;
        return DataConverter.Default.PayloadConverter.ToValue<string>(payload);
    }

    private sealed class ClientOutbound(ClientOutboundInterceptor next) : ClientOutboundInterceptor(next)
    {
        public override Task<Temporalio.Client.WorkflowHandle<TWorkflow, TResult>> StartWorkflowAsync<TWorkflow, TResult>(
            StartWorkflowInput input)
        {
            var tenant = CurrentTenant.Value;
            if (!string.IsNullOrWhiteSpace(tenant))
            {
                var headers = input.Headers is not null
                    ? new Dictionary<string, Payload>(input.Headers)
                    : new Dictionary<string, Payload>();
                InjectTenantHeader(headers, tenant);
                input = input with { Headers = headers };
            }
            return base.StartWorkflowAsync<TWorkflow, TResult>(input);
        }
    }

    private sealed class WorkflowInbound(WorkflowInboundInterceptor next) : WorkflowInboundInterceptor(next)
    {
        private string? _workflowTenant;

        public override void Init(WorkflowOutboundInterceptor outbound) =>
            base.Init(new WorkflowOutbound(outbound, () => _workflowTenant));

        public override Task<object?> ExecuteWorkflowAsync(ExecuteWorkflowInput input)
        {
            _workflowTenant = ExtractTenantHeader(Workflow.Info.Headers);
            return base.ExecuteWorkflowAsync(input);
        }
    }

    private sealed class WorkflowOutbound(WorkflowOutboundInterceptor next, Func<string?> getTenant)
        : WorkflowOutboundInterceptor(next)
    {
        public override Task<TResult> ScheduleActivityAsync<TResult>(ScheduleActivityInput input)
        {
            var tenant = getTenant();
            if (!string.IsNullOrWhiteSpace(tenant))
            {
                var headers = input.Headers is not null
                    ? new Dictionary<string, Payload>(input.Headers)
                    : new Dictionary<string, Payload>();
                InjectTenantHeader(headers, tenant);
                input = input with { Headers = headers };
            }
            return base.ScheduleActivityAsync<TResult>(input);
        }
    }

    private sealed class ActivityInbound(ActivityInboundInterceptor next) : ActivityInboundInterceptor(next)
    {
        public override async Task<object?> ExecuteActivityAsync(ExecuteActivityInput input)
        {
            var prev = CurrentTenant.Value;
            CurrentTenant.Value = ExtractTenantHeader(input.Headers);
            try
            {
                return await base.ExecuteActivityAsync(input);
            }
            finally
            {
                CurrentTenant.Value = prev;
            }
        }
    }
}
