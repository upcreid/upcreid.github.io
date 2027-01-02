namespace KubeShop.Operator;

public enum WorkloadTier
{
    Small,
    Medium,
    Large
}

public sealed record KubeShopAppSpec(
    string Image,
    int Replicas,
    WorkloadTier Tier = WorkloadTier.Medium);

public sealed record KubeShopAppStatus(
    string Phase,
    long ObservedGeneration,
    int DesiredReplicas,
    string? Message = null);

public sealed class KubeShopApp
{
    public required string Uid { get; init; }
    public required string Namespace { get; init; }
    public required string Name { get; init; }
    public long Generation { get; set; } = 1;
    public DateTimeOffset? DeletionTimestamp { get; set; }
    public List<string> Finalizers { get; } = [];
    public required KubeShopAppSpec Spec { get; set; }
    public KubeShopAppStatus? Status { get; set; }
}

public sealed record OwnerReference(
    string ApiVersion,
    string Kind,
    string Name,
    string Uid,
    bool Controller = true,
    bool BlockOwnerDeletion = true);

public sealed record ResourceProfile(string CpuRequest, string MemoryRequest, string MemoryLimit);

public sealed record DesiredDeployment(
    string Namespace,
    string Name,
    string Image,
    int Replicas,
    ResourceProfile Resources,
    bool RunAsNonRoot,
    bool ReadOnlyRootFilesystem,
    OwnerReference Owner);

public sealed record ReconcileResult(bool Requeue, TimeSpan? RequeueAfter, bool Deleted = false)
{
    public static ReconcileResult Done(TimeSpan requeueAfter) => new(true, requeueAfter, false);
    public static ReconcileResult Removed() => new(false, null, true);
}

public interface IClusterGateway
{
    /// <summary>
    /// Applies the desired Deployment idempotently (Server-Side Apply semantics).
    /// Returns true if the live state was created or modified; false if already converged.
    /// </summary>
    Task<bool> ApplyDeploymentAsync(DesiredDeployment deployment, CancellationToken ct);

    /// <summary>
    /// Cleans up external resources (e.g., DNS records, object buckets) before Finalizer removal.
    /// </summary>
    Task CleanupExternalResourcesAsync(string @namespace, string name, CancellationToken ct);
}
