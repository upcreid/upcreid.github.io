using KubeShop.Operator;
using Xunit;

namespace KubeShop.Operator.Tests;

public sealed class InMemoryClusterGateway : IClusterGateway
{
    public Dictionary<string, DesiredDeployment> Deployments { get; } = new();
    public List<string> CleanedUpKeys { get; } = [];

    public Task<bool> ApplyDeploymentAsync(DesiredDeployment deployment, CancellationToken ct)
    {
        var key = $"{deployment.Namespace}/{deployment.Name}";
        if (Deployments.TryGetValue(key, out var existing) && existing == deployment)
        {
            return Task.FromResult(false);
        }

        Deployments[key] = deployment;
        return Task.FromResult(true);
    }

    public Task CleanupExternalResourcesAsync(string @namespace, string name, CancellationToken ct)
    {
        CleanedUpKeys.Add($"{@namespace}/{name}");
        return Task.CompletedTask;
    }
}

public sealed class KubeShopAppReconcilerTests
{
    private static KubeShopApp CreateSampleApp(int replicas = 3, string image = "ghcr.io/kubeshop/orders:2.1.0") => new()
    {
        Uid = "uid-orders-001",
        Namespace = "kubeshop-prod",
        Name = "orders-service",
        Generation = 1,
        Spec = new KubeShopAppSpec(image, replicas, WorkloadTier.Medium)
    };

    [Fact]
    public async Task FirstReconcile_CreatesHardenedDeployment_AddsFinalizer_AndSetsOwnerReference()
    {
        var gateway = new InMemoryClusterGateway();
        var reconciler = new KubeShopAppReconciler(gateway);
        var app = CreateSampleApp();

        var result = await reconciler.ReconcileAsync(app);

        Assert.True(result.Requeue);
        Assert.Contains(KubeShopAppReconciler.FinalizerName, app.Finalizers);
        Assert.Equal("Progressing", app.Status?.Phase);
        Assert.Equal(1, app.Status?.ObservedGeneration);

        var deploy = Assert.Single(gateway.Deployments).Value;
        Assert.True(deploy.RunAsNonRoot);
        Assert.True(deploy.ReadOnlyRootFilesystem);
        Assert.Equal("uid-orders-001", deploy.Owner.Uid);
        Assert.Equal("KubeShopApp", deploy.Owner.Kind);
    }

    [Fact]
    public async Task SecondReconcile_WithSameSpec_IsIdempotent_AndConvergesToReady()
    {
        var gateway = new InMemoryClusterGateway();
        var reconciler = new KubeShopAppReconciler(gateway);
        var app = CreateSampleApp();

        await reconciler.ReconcileAsync(app);
        await reconciler.ReconcileAsync(app);

        Assert.Single(app.Finalizers);
        Assert.Equal("Ready", app.Status?.Phase);
        Assert.Equal(1, app.Status?.ObservedGeneration);
    }

    [Fact]
    public async Task SpecUpdate_UpdatesDeployment_AndAdvancesObservedGeneration()
    {
        var gateway = new InMemoryClusterGateway();
        var reconciler = new KubeShopAppReconciler(gateway);
        var app = CreateSampleApp(replicas: 2);
        await reconciler.ReconcileAsync(app);

        app.Spec = app.Spec with { Replicas = 5, Tier = WorkloadTier.Large };
        app.Generation = 2;

        await reconciler.ReconcileAsync(app);

        Assert.Equal("Progressing", app.Status?.Phase);
        Assert.Equal(2, app.Status?.ObservedGeneration);
        Assert.Equal(5, gateway.Deployments["kubeshop-prod/orders-service-deploy"].Replicas);
        Assert.Equal("1Gi", gateway.Deployments["kubeshop-prod/orders-service-deploy"].Resources.MemoryLimit);
    }

    [Fact]
    public async Task DeletionTimestamp_RunsExternalCleanup_AndRemovesFinalizer()
    {
        var gateway = new InMemoryClusterGateway();
        var reconciler = new KubeShopAppReconciler(gateway);
        var app = CreateSampleApp();
        await reconciler.ReconcileAsync(app);

        app.DeletionTimestamp = DateTimeOffset.UtcNow;
        var result = await reconciler.ReconcileAsync(app);

        Assert.True(result.Deleted);
        Assert.Empty(app.Finalizers);
        Assert.Contains("kubeshop-prod/orders-service", gateway.CleanedUpKeys);
        Assert.Equal("Terminated", app.Status?.Phase);
    }

    [Fact]
    public async Task LatestTag_IsRejected_WithoutMutatingCluster()
    {
        var gateway = new InMemoryClusterGateway();
        var reconciler = new KubeShopAppReconciler(gateway);
        var app = CreateSampleApp(image: "ghcr.io/kubeshop/orders:latest");

        var result = await reconciler.ReconcileAsync(app);

        Assert.False(result.Requeue);
        Assert.Empty(gateway.Deployments);
        Assert.Equal("Invalid", app.Status?.Phase);
    }

    [Fact]
    public async Task OutOfRangeReplicas_IsRejected()
    {
        var gateway = new InMemoryClusterGateway();
        var reconciler = new KubeShopAppReconciler(gateway);
        var app = CreateSampleApp(replicas: 50);

        await reconciler.ReconcileAsync(app);

        Assert.Empty(gateway.Deployments);
        Assert.Equal("Invalid", app.Status?.Phase);
    }
}
