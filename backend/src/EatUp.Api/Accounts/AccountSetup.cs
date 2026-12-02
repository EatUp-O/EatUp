using EatUp.Api.Data;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Identity;

namespace EatUp.Api.Accounts;

public static class AccountSetup
{
    public const string CookieName = "EatUp.Auth";

    public static void AddAccounts(this IServiceCollection services, IConfiguration config, IHostEnvironment env)
    {
        services.Configure<AccountOptions>(config.GetSection(AccountOptions.Section));
        services.AddHttpContextAccessor();
        services.AddScoped<CurrentUser>();
        services.AddScoped<AccountStore>();
        services.AddScoped<DemoAccount>();
        services.AddSingleton<IGoogleTokenValidator, GoogleTokenValidator>();

        services.AddAuthentication(IdentityConstants.ApplicationScheme).AddIdentityCookies();
        services.AddAuthorization();
        services.AddIdentityCore<IdentityUser>(ConfigureIdentity)
            .AddEntityFrameworkStores<EatUpDb>()
            .AddSignInManager();
        services.ConfigureApplicationCookie(o => ConfigureCookie(o, env));
    }

    // Length over symbol rules, as NIST SP 800-63B advises.
    private static void ConfigureIdentity(IdentityOptions o)
    {
        o.User.RequireUniqueEmail = true;
        o.Password.RequiredLength = 8;
        o.Password.RequireDigit = false;
        o.Password.RequireLowercase = false;
        o.Password.RequireUppercase = false;
        o.Password.RequireNonAlphanumeric = false;
        o.Lockout.MaxFailedAccessAttempts = 5;
        o.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(5);
    }

    private static void ConfigureCookie(CookieAuthenticationOptions o, IHostEnvironment env)
    {
        o.Cookie.Name = CookieName;
        o.Cookie.HttpOnly = true;
        o.Cookie.SameSite = SameSiteMode.Strict;
        // Deployments sit behind HTTPS; only local development runs on plain http. Browsers and curl send it to localhost anyway.
        o.Cookie.SecurePolicy = env.IsDevelopment() ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always;
        o.ExpireTimeSpan = TimeSpan.FromDays(30);
        o.SlidingExpiration = true;
        // An API answers with a status; the web app shows its own login page.
        o.Events.OnRedirectToLogin = context => StatusOnly(context.Response, StatusCodes.Status401Unauthorized);
        o.Events.OnRedirectToAccessDenied = context => StatusOnly(context.Response, StatusCodes.Status403Forbidden);
    }

    private static Task StatusOnly(HttpResponse response, int status)
    {
        response.StatusCode = status;
        return Task.CompletedTask;
    }
}
