namespace KubeShop.Operator;

public static class DesiredStateBuilder
{
    public static ResourceProfile ResolveResources(WorkloadTier tier) => tier switch
    {
        WorkloadTier.Small => new("100m", "128Mi", "256Mi"),
        WorkloadTier.Medium => new("250m", "256Mi", "512Mi"),
        WorkloadTier.Large => new("500m", "512Mi", "1Gi"),
        _ => throw new ArgumentOutOfRangeException(nameof(tier), tier, "Unsupported tier")
    };

    public static DesiredDeployment BuildDeployment(KubeShopApp app)
    {
        var owner = new OwnerReference(
            ApiVersion: "platform.kubeshop.io/v1alpha1",
            Kind: "KubeShopApp",
            Name: app.Name,
            Uid: app.Uid);

        return new DesiredDeployment(
            Namespace: app.Namespace,
            Name: $"{app.Name}-deploy",
            Image: app.Spec.Image,
            Replicas: app.Spec.Replicas,
            Resources: ResolveResources(app.Spec.Tier),
            RunAsNonRoot: true,
            ReadOnlyRootFilesystem: true,
            Owner: owner);
    }
}

public sealed class KubeShopAppReconciler(IClusterGateway cluster)
{
    public const string FinalizerName = "platform.kubeshop.io/cleanup";

    public async Task<ReconcileResult> ReconcileAsync(KubeShopApp app, CancellationToken ct = default)
    {
        // 1. Deletion path: run external cleanup then remove finalizer
        if (app.DeletionTimestamp is not null)
        {
            if (app.Finalizers.Contains(FinalizerName))
            {
                await cluster.CleanupExternalResourcesAsync(app.Namespace, app.Name, ct);
                app.Finalizers.Remove(FinalizerName);
            }

            app.Status = new KubeShopAppStatus("Terminated", app.Generation, 0, "External cleanup completed");
            return ReconcileResult.Removed();
        }

        // 2. Guardrail validation (mirrors CRD CEL rules)
        if (app.Spec.Replicas is < 1 or > 20)
        {
            app.Status = new KubeShopAppStatus("Invalid", app.Generation, 0, "Replicas must be between 1 and 20");
            return new ReconcileResult(false, null);
        }

        if (app.Spec.Image.EndsWith(":latest", StringComparison.OrdinalIgnoreCase))
        {
            app.Status = new KubeShopAppStatus("Invalid", app.Generation, 0, "Mutable :latest image tag is forbidden");
            return new ReconcileResult(false, null);
        }

        // 3. Ensure Finalizer is registered idempotently
        if (!app.Finalizers.Contains(FinalizerName))
        {
            app.Finalizers.Add(FinalizerName);
        }

        // 4. Converge desired child Deployment with PSS-restricted defaults & OwnerReference
        var desired = DesiredStateBuilder.BuildDeployment(app);
        var changed = await cluster.ApplyDeploymentAsync(desired, ct);

        // 5. Patch /status only (never mutate /spec)
        app.Status = new KubeShopAppStatus(
            Phase: changed ? "Progressing" : "Ready",
            ObservedGeneration: app.Generation,
            DesiredReplicas: app.Spec.Replicas,
            Message: changed ? "Deployment applied" : "In sync with desired state");

        return ReconcileResult.Done(TimeSpan.FromMinutes(5));
    }
}
