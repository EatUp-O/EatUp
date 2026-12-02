using EatUp.Api.Data;
using EatUp.Api.Domain;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace EatUp.Api.Accounts;

/// <summary>Makes sure the configured demo account exists with its configured password, owns the old data and has demo food.</summary>
public class DemoAccount(
    IOptions<AccountOptions> options, IHostEnvironment env, UserManager<IdentityUser> users, AccountStore accounts,
    CurrentUser currentUser, EatUpDb db, Catalog catalog, TimeProvider time)
{
    private DemoAccountOptions Demo => options.Value.Demo;

    public async Task EnsureAsync()
    {
        await ThrowIfNobodyCouldSignInAsync();
        if (!Demo.IsConfigured(env)) return;

        var user = await users.FindByEmailAsync(Demo.Email!) ?? await CreateUserAsync();
        await KeepConfiguredPasswordAsync(user);
        await accounts.ClaimUnownedDataAsync(user.Id);

        currentUser.ActFor(user.Id);
        if (await accounts.EnsureProfileAsync(user.Id)) await DemoData.SeedAsync(db, catalog, time);
        else if (await HasNeverHadFoodAsync()) await DemoData.ResetItemsAsync(db, catalog, time);
    }

    // An existing account picked as the demo gets food too, but one whose food was eaten isn't filled up again on restart.
    private async Task<bool> HasNeverHadFoodAsync() => !await db.Items.AnyAsync() && !await db.ConsumeEvents.AnyAsync();

    public async Task<IdentityUser?> FindAsync() => Demo.IsConfigured(env) ? await users.FindByEmailAsync(Demo.Email!) : null;

    // Fails the start, so a host missing the login shows up at once instead of as an app nobody can open.
    private async Task ThrowIfNobodyCouldSignInAsync()
    {
        if (Demo.IsHalfConfigured(env))
            throw new InvalidOperationException("Set both Accounts:Demo:Email and Accounts:Demo:Password, or neither.");
        if (options.Value.AllowSignUps || Demo.IsConfigured(env) || await users.Users.AnyAsync()) return;
        throw new InvalidOperationException(
            "Sign-ups are off and there are no accounts: set Accounts:Demo:Email and Accounts:Demo:Password, or allow sign-ups.");
    }

    private async Task<IdentityUser> CreateUserAsync()
    {
        var user = new IdentityUser { UserName = Demo.Email, Email = Demo.Email, EmailConfirmed = true };
        ThrowIfFailed(Demo.HasPassword ? await users.CreateAsync(user, Demo.Password!) : await users.CreateAsync(user));
        return user;
    }

    // The host's setting is the truth: a changed secret must not lock the monitor out of an account made with the old one.
    // The new password is checked first, so a bad one leaves the old one working.
    private async Task KeepConfiguredPasswordAsync(IdentityUser user)
    {
        if (!Demo.HasPassword || await users.CheckPasswordAsync(user, Demo.Password!)) return;
        foreach (var validator in users.PasswordValidators) ThrowIfFailed(await validator.ValidateAsync(users, user, Demo.Password));
        ThrowIfFailed(await users.RemovePasswordAsync(user));
        ThrowIfFailed(await users.AddPasswordAsync(user, Demo.Password!));
    }

    private static void ThrowIfFailed(IdentityResult result)
    {
        if (result.Succeeded) return;
        throw new InvalidOperationException("The demo account in Accounts:Demo can't be set up: " + string.Join(" ", result.Errors.Select(e => e.Description)));
    }
}
