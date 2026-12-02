using System.Net;
using System.Net.Http.Json;
using EatUp.Api;
using EatUp.Api.Accounts;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;

namespace EatUp.Tests;

/// <summary>Test clients and scopes signed in as an account; the test host runs in Development with the local demo account.</summary>
public static class TestAccounts
{
    /// <summary>Signed in as the demo account. Without the client header it acts like a request from another website.</summary>
    public static HttpClient CreateDemoClient(this WebApplicationFactory<Program> app, bool withClientHeader = true)
    {
        var client = app.CreateClient();
        var signIn = new HttpRequestMessage(HttpMethod.Post, "/api/auth/demo") { Headers = { { Endpoints.ClientHeader, "1" } } };
        // Sync, so test constructors can use it; the test server only offers the async call.
        var response = client.SendAsync(signIn).GetAwaiter().GetResult();
        if (response.StatusCode != HttpStatusCode.NoContent) throw new InvalidOperationException($"Demo sign-in failed: {response.StatusCode}");
        if (withClientHeader) client.DefaultRequestHeaders.Add(Endpoints.ClientHeader, "1");
        return client;
    }

    /// <summary>A new account, signed in.</summary>
    public static async Task<HttpClient> CreateNewAccountClientAsync(this WebApplicationFactory<Program> app, string? email = null)
    {
        var client = app.CreateClient();
        client.DefaultRequestHeaders.Add(Endpoints.ClientHeader, "1");
        var response = await client.PostAsync("/api/auth/register", JsonContent.Create(
            new CredentialsInput(email ?? $"user-{Guid.NewGuid():N}@example.com", "correct horse battery")));
        if (response.StatusCode != HttpStatusCode.NoContent) throw new InvalidOperationException($"Register failed: {response.StatusCode} {await response.Content.ReadAsStringAsync()}");
        return client;
    }

    /// <summary>A service scope that sees the demo account's data, as a request signed in as it would.</summary>
    public static async Task<IServiceScope> CreateDemoScopeAsync(this WebApplicationFactory<Program> app)
    {
        var scope = app.Services.CreateScope();
        var users = scope.ServiceProvider.GetRequiredService<UserManager<IdentityUser>>();
        var demo = await users.FindByEmailAsync(DemoEmail) ?? throw new InvalidOperationException("No demo account.");
        scope.ServiceProvider.GetRequiredService<CurrentUser>().ActFor(demo.Id);
        return scope;
    }

    public const string DemoEmail = "demo@eatup.local";
}
