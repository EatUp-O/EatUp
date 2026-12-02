using EatUp.Api.Accounts;
using EatUp.Api.Data;
using EatUp.Api.Domain;
using Microsoft.EntityFrameworkCore;

namespace EatUp.Api.Services;

public record DailyCheckResult(NotificationMessage? Message, int Sent);

/// <summary>Sends the current account's daily "use it up" notification to its subscribed devices when it's due.</summary>
public class DailyCheck(EatUpDb db, Pantry pantry, Catalog catalog, IPushSender push, TimeProvider time)
{
    public async Task<DailyCheckResult> RunAsync(bool force = false, CancellationToken ct = default)
    {
        var profile = await pantry.GetProfileAsync();
        var items = await pantry.GetActiveAsync(profile);
        var top = SuggestionEngine.Suggest(catalog, profile, items, limit: 1).FirstOrDefault();

        var topTitle = top is null ? null : catalog.TextOf(top.Recipe, profile.LanguageOrDefault).Title;
        var message = DailyNotification.Decide(profile, items, topTitle, time.GetUtcNow(), force);
        if (message is null) return new DailyCheckResult(null, 0);

        var sent = await SendToDevicesAsync(new { title = message.Title, body = message.Body, url = message.Url }, ct);
        // Only use up the day once something was delivered, so a device subscribed later today still gets it.
        if (sent > 0)
        {
            profile.LastNotifiedOn = message.LocalDate;
            await db.SaveChangesAsync(ct);
        }
        return new DailyCheckResult(message, sent);
    }

    public async Task<int> SendToDevicesAsync(object payload, CancellationToken ct = default)
    {
        var sent = 0;
        foreach (var sub in await db.PushSubscriptions.ToListAsync(ct))
        {
            switch (await push.SendAsync(sub, payload, ct))
            {
                case PushResult.Sent: sent++; break;
                case PushResult.Gone: db.PushSubscriptions.Remove(sub); break;
            }
        }
        await db.SaveChangesAsync(ct);
        return sent;
    }
}

public class DailyNotificationJob(IServiceScopeFactory scopes, IConfiguration config, ILogger<DailyNotificationJob> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        var interval = TimeSpan.FromMinutes(config.GetValue("Push:CheckIntervalMinutes", 5));
        using var timer = new PeriodicTimer(interval);
        do
        {
            foreach (var userId in await AccountsWithDevicesAsync(ct)) await CheckAccountAsync(userId, ct);
        } while (await timer.WaitForNextTickAsync(ct));
    }

    private async Task<List<string>> AccountsWithDevicesAsync(CancellationToken ct)
    {
        try
        {
            using var scope = scopes.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<EatUpDb>();
            // Devices from before accounts have no owner yet; acting for "" would show them every owner-less row.
            return await db.PushSubscriptions.IgnoreQueryFilters().Where(s => s.UserId != "").Select(s => s.UserId).Distinct().ToListAsync(ct);
        }
        catch (Exception e) when (e is not OperationCanceledException)
        {
            logger.LogError(e, "Daily notification check failed");
            return [];
        }
    }

    // One scope per account, so each check only ever sees that account's data.
    private async Task CheckAccountAsync(string userId, CancellationToken ct)
    {
        try
        {
            using var scope = scopes.CreateScope();
            scope.ServiceProvider.GetRequiredService<CurrentUser>().ActFor(userId);
            var result = await scope.ServiceProvider.GetRequiredService<DailyCheck>().RunAsync(ct: ct);
            if (result.Message is not null)
                logger.LogInformation("Daily notification sent to {Count} device(s): {Title}", result.Sent, result.Message.Title);
        }
        catch (Exception e) when (e is not OperationCanceledException)
        {
            logger.LogError(e, "Daily notification check failed");
        }
    }
}
