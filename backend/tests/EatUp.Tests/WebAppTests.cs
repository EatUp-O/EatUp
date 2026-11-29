using System.Net;
using Microsoft.AspNetCore.Hosting;

namespace EatUp.Tests;

public sealed class WebAppTests : IClassFixture<ApiTests.Factory>, IDisposable
{
    private const string AppHtml = "<!doctype html><div id=\"root\"></div>";
    private readonly ApiTests.Factory _factory;
    private readonly string _webRoot = Directory.CreateTempSubdirectory("eatup-wwwroot-").FullName;
    private readonly HttpClient _client;

    public WebAppTests(ApiTests.Factory factory)
    {
        _factory = factory;
        File.WriteAllText(Path.Combine(_webRoot, "index.html"), AppHtml);
        Directory.CreateDirectory(Path.Combine(_webRoot, "assets"));
        File.WriteAllText(Path.Combine(_webRoot, "assets", "app.js"), "console.log('EatUp')");
        _client = factory.WithWebHostBuilder(b => b.UseWebRoot(_webRoot)).CreateClient();
    }

    public void Dispose() => Directory.Delete(_webRoot, recursive: true);

    [Theory]
    [InlineData("/")]
    [InlineData("/profile")]
    public async Task Pages_get_the_app(string path)
    {
        var response = await _client.GetAsync(path);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("text/html", response.Content.Headers.ContentType?.MediaType);
        Assert.Equal(AppHtml, await response.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Assets_are_served_as_files()
    {
        var response = await _client.GetAsync("/assets/app.js");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("console.log('EatUp')", await response.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task The_api_still_answers_next_to_the_app()
    {
        var response = await _client.GetAsync("/api/health");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("application/json", response.Content.Headers.ContentType?.MediaType);
    }

    [Theory]
    [InlineData("/api/no-such-endpoint")]
    [InlineData("/api/items/not-a-number")]
    [InlineData("/api/no-such-file.json")]
    public async Task An_unknown_api_path_is_a_404_not_the_app(string path)
    {
        var response = await _client.GetAsync(path);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.DoesNotContain("id=\"root\"", await response.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Without_a_built_web_app_nothing_but_the_api_is_served()
    {
        var response = await _factory.CreateClient().GetAsync("/profile");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }
}
