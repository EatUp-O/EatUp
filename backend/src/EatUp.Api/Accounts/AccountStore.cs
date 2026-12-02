using EatUp.Api.Data;
using EatUp.Api.Domain;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace EatUp.Api.Accounts;

/// <summary>Creates accounts with their profile, and hands data from the single-user days to an account.</summary>
public class AccountStore(UserManager<IdentityUser> users, EatUpDb db)
{
    /// <summary>
    /// A null password makes an account that only signs in with Google. Only an email someone proved they own, as Google
    /// does, is confirmed; a typed one is not, because nothing here sends mail.
    /// </summary>
    public async Task<(IdentityUser? User, IdentityResult Result)> CreateAsync(string email, string? password, bool emailConfirmed = false)
    {
        var user = new IdentityUser { UserName = email, Email = email, EmailConfirmed = emailConfirmed };
        var result = password is null ? await users.CreateAsync(user) : await users.CreateAsync(user, password);
        if (!result.Succeeded) return (null, result);

        await EnsureProfileAsync(user.Id);
        return (user, result);
    }

    /// <summary>Data saved before accounts existed has no owner; only the configured demo account takes it over.</summary>
    public async Task ClaimUnownedDataAsync(string userId)
    {
        await ClaimAsync(db.Items, userId);
        await ClaimAsync(db.Shopping, userId);
        await ClaimAsync(db.PushSubscriptions, userId);
        await ClaimAsync(db.ConsumeEvents, userId);
        await ClaimUnplannedWeeksAsync(userId);
        await ClaimUnownedProfileAsync(userId);
    }

    public async Task<bool> EnsureProfileAsync(string userId)
    {
        if (await db.Profiles.IgnoreQueryFilters().AnyAsync(p => p.UserId == userId)) return false;
        db.Profiles.Add(new UserProfile { UserId = userId });
        await db.SaveChangesAsync();
        return true;
    }

    // An account has one plan per week: an old plan for a week the account already plans stays owner-less.
    private Task<int> ClaimUnplannedWeeksAsync(string userId) =>
        db.MealPlans.IgnoreQueryFilters()
            .Where(old => old.UserId == "" && !db.MealPlans.IgnoreQueryFilters().Any(p => p.UserId == userId && p.WeekStart == old.WeekStart))
            .ExecuteUpdateAsync(s => s.SetProperty(p => p.UserId, userId));

    private static Task<int> ClaimAsync<T>(DbSet<T> rows, string userId) where T : class, IOwnedByUser =>
        rows.IgnoreQueryFilters().Where(r => r.UserId == "").ExecuteUpdateAsync(s => s.SetProperty(r => r.UserId, userId));

    // An account has one profile: the old one moves in whole, or its settings replace the defaults of an account made since.
    private async Task ClaimUnownedProfileAsync(string userId)
    {
        if (await db.Profiles.IgnoreQueryFilters().SingleOrDefaultAsync(p => p.UserId == "") is not { } legacy) return;
        if (await db.Profiles.IgnoreQueryFilters().SingleOrDefaultAsync(p => p.UserId == userId) is not { } current)
        {
            await ClaimAsync(db.Profiles, userId);
            return;
        }

        CopySettings(legacy, current);
        db.Profiles.Remove(legacy);
        await db.SaveChangesAsync();
    }

    private static void CopySettings(UserProfile from, UserProfile to)
    {
        to.Diet = from.Diet;
        to.Allergens = from.Allergens.ToList();
        to.NotificationTime = from.NotificationTime;
        to.TimeZone = from.TimeZone;
        to.NotificationsEnabled = from.NotificationsEnabled;
        to.Language = from.Language ?? to.Language;
        to.LastNotifiedOn = null;
    }
}
