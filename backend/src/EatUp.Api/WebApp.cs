namespace EatUp.Api;

public static class WebApp
{
    /// <summary>
    /// Serves the built web app from the web root, as the demo container does. Under <c>npm run dev</c> Vite serves it
    /// and the web root is empty, so nothing is mapped.
    /// </summary>
    public static void MapWebApp(this WebApplication app)
    {
        if (!app.Environment.WebRootFileProvider.GetFileInfo("index.html").Exists) return;

        app.UseStaticFiles();
        // A mistyped API call must stay a 404, not get the app's HTML with a 200.
        app.MapFallback("/api/{**path}", () => Results.NotFound()).ExcludeFromDescription();
        app.MapFallbackToFile("index.html");
    }
}
