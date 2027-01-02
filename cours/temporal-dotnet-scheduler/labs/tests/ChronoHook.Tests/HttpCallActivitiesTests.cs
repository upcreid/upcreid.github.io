using System.Net;
using System.Net.Http.Headers;
using ChronoHook.Contracts;
using ChronoHook.Worker.Activities;
using Microsoft.Extensions.Logging.Abstractions;
using Temporalio.Exceptions;
using Temporalio.Testing;
using Xunit;

namespace ChronoHook.Tests;

public sealed class HttpCallActivitiesTests
{
    [Fact]
    public async Task ExecuteHttpCall_ReturnsSuccessAndSendsIdempotencyKey_OnHttp200()
    {
        HttpRequestMessage? captured = null;
        var factory = CreateFactory(req =>
        {
            captured = req;
            return new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent("{\"ok\":true}")
            };
        });

        var activities = new HttpCallActivities(factory, NullLogger<HttpCallActivities>.Instance);
        var env = new ActivityEnvironment();
        var job = new ScheduledHttpJob("job-200", "https://target.test/ok", "POST", Body: "{}");

        var result = await env.RunAsync(() => activities.ExecuteHttpCallAsync(job));

        Assert.True(result.IsSuccess);
        Assert.Equal(200, result.StatusCode);
        Assert.Equal(1, result.Attempt);
        Assert.NotNull(captured);
        Assert.True(captured!.Headers.Contains("Idempotency-Key"));
        Assert.Equal("job-200", captured.Headers.GetValues("X-ChronoHook-JobId").Single());
    }

    [Fact]
    public async Task ExecuteHttpCall_ThrowsNonRetryableFailure_OnHttp400()
    {
        var factory = CreateFactory(_ => new HttpResponseMessage(HttpStatusCode.BadRequest)
        {
            Content = new StringContent("invalid json")
        });

        var activities = new HttpCallActivities(factory, NullLogger<HttpCallActivities>.Instance);
        var env = new ActivityEnvironment();
        var job = new ScheduledHttpJob("job-400", "https://target.test/bad");

        var ex = await Assert.ThrowsAsync<ApplicationFailureException>(
            () => env.RunAsync(() => activities.ExecuteHttpCallAsync(job)));

        Assert.True(ex.NonRetryable);
        Assert.Equal("HttpClientError", ex.ErrorType);
    }

    [Fact]
    public async Task ExecuteHttpCall_ThrowsRetryableFailureWithRetryAfter_OnHttp503()
    {
        var factory = CreateFactory(_ =>
        {
            var resp = new HttpResponseMessage(HttpStatusCode.ServiceUnavailable)
            {
                Content = new StringContent("maintenance")
            };
            resp.Headers.RetryAfter = new RetryConditionHeaderValue(TimeSpan.FromSeconds(12));
            return resp;
        });

        var activities = new HttpCallActivities(factory, NullLogger<HttpCallActivities>.Instance);
        var env = new ActivityEnvironment();
        var job = new ScheduledHttpJob("job-503", "https://target.test/flaky");

        var ex = await Assert.ThrowsAsync<ApplicationFailureException>(
            () => env.RunAsync(() => activities.ExecuteHttpCallAsync(job)));

        Assert.False(ex.NonRetryable);
        Assert.Equal("HttpTransientError", ex.ErrorType);
        Assert.Equal(TimeSpan.FromSeconds(12), ex.NextRetryDelay);
    }

    private static IHttpClientFactory CreateFactory(Func<HttpRequestMessage, HttpResponseMessage> responder) =>
        new StubHttpClientFactory(responder);

    private sealed class StubHttpClientFactory(Func<HttpRequestMessage, HttpResponseMessage> responder) : IHttpClientFactory
    {
        public HttpClient CreateClient(string name) => new(new StubHandler(responder));
    }

    private sealed class StubHandler(Func<HttpRequestMessage, HttpResponseMessage> responder) : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken) =>
            Task.FromResult(responder(request));
    }
}
