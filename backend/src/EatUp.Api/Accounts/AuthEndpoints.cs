using EatUp.Api.Data;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace EatUp.Api.Accounts;

public record AuthConfigDto(string? GoogleClientId, bool SignUpsEnabled, bool DemoAutoSignIn);
public record AccountDto(string Email);
public record CredentialsInput(string Email, string Password);
public record GoogleSignInInput(string IdToken);
/// <summary>The push endpoint of this device, if it has one, so its reminders stop with the session.</summary>
public record LogoutInput(string? DeviceEndpoint);

/// <summary>Email + password accounts in an HttpOnly cookie, with optional Google sign-in.</summary>
public static class AuthEndpoints
{
    public static void MapAuth(this RouteGroupBuilder api, IHostEnvironment env)
    {
        var auth = api.MapGroup("/auth").AllowAnonymous();
        auth.MapGet("/config", GetConfig);
        auth.MapGet("/me", GetMeAsync).Produces<AccountDto>().Produces(StatusCodes.Status401Unauthorized);
        auth.MapPost("/register", RegisterAsync)
            .Produces(StatusCodes.Status204NoContent).ProducesValidationProblem().ProducesProblem(StatusCodes.Status403Forbidden);
        auth.MapPost("/login", LogInAsync).Produces(StatusCodes.Status204NoContent).ProducesProblem(StatusCodes.Status401Unauthorized);
        auth.MapPost("/logout", LogOutAsync).Produces(StatusCodes.Status204NoContent);
        auth.MapPost("/google", SignInWithGoogleAsync)
            .Produces(StatusCodes.Status204NoContent).ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden).Produces(StatusCodes.Status404NotFound)
            .ProducesProblem(StatusCodes.Status409Conflict);
        // Never mapped outside local development, so a passwordless way in can't reach a deployment by a config slip.
        if (env.IsDevelopment())
            auth.MapPost("/demo", SignInAsDemoAsync).Produces(StatusCodes.Status204NoContent).Produces(StatusCodes.Status404NotFound);
    }

    private static AuthConfigDto GetConfig(IOptions<AccountOptions> options, IWebHostEnvironment env) =>
        new(GoogleClientIdOf(options), options.Value.AllowSignUps, DemoAutoSignInEnabled(options, env));

    private static async Task<IResult> GetMeAsync(CurrentUser currentUser, UserManager<IdentityUser> users) =>
        currentUser.Id is { } id && await users.FindByIdAsync(id) is { Email: { } email }
            ? Results.Ok(new AccountDto(email))
            : Results.Unauthorized();

    private static async Task<IResult> RegisterAsync(
        CredentialsInput input, IOptions<AccountOptions> options, AccountStore accounts, SignInManager<IdentityUser> signIn)
    {
        if (!options.Value.AllowSignUps) return SignUpsClosed();
        var email = input.Email.Trim();
        if (!IsEmail(email)) return Invalid("email", "Enter a valid email address.");

        var (user, result) = await accounts.CreateAsync(email, input.Password);
        if (user is null) return Results.ValidationProblem(ErrorsOf(result));
        await signIn.SignInAsync(user, isPersistent: true);
        return Results.NoContent();
    }

    private static async Task<IResult> LogInAsync(CredentialsInput input, SignInManager<IdentityUser> signIn)
    {
        var result = await signIn.PasswordSignInAsync(input.Email.Trim(), input.Password, isPersistent: true, lockoutOnFailure: true);
        if (result.Succeeded) return Results.NoContent();
        return Results.Problem(
            result.IsLockedOut ? "Too many failed attempts. Try again in a few minutes." : "Wrong email or password.",
            statusCode: StatusCodes.Status401Unauthorized);
    }

    // One request, so the device can't keep getting this account's reminders after a log-out that half failed.
    private static async Task<IResult> LogOutAsync(LogoutInput? input, EatUpDb db, SignInManager<IdentityUser> signIn)
    {
        if (input?.DeviceEndpoint is { Length: > 0 } endpoint)
            await db.PushSubscriptions.Where(s => s.Endpoint == endpoint).ExecuteDeleteAsync();
        await signIn.SignOutAsync();
        return Results.NoContent();
    }

    private static async Task<IResult> SignInWithGoogleAsync(
        GoogleSignInInput input, IOptions<AccountOptions> options, IGoogleTokenValidator validator,
        UserManager<IdentityUser> users, AccountStore accounts, SignInManager<IdentityUser> signIn)
    {
        if (GoogleClientIdOf(options) is not { } clientId) return Results.NotFound();
        if (await validator.ValidateAsync(input.IdToken, clientId) is not { EmailVerified: true } google)
            return Results.Problem("Google sign-in failed.", statusCode: StatusCodes.Status401Unauthorized);

        var user = await users.FindByLoginAsync(GoogleProvider, google.Subject);
        if (user is null && await users.FindByEmailAsync(google.Email) is { } sameEmail)
        {
            if (!sameEmail.EmailConfirmed) return EmailTakenByPassword();
            user = sameEmail;
        }
        if (user is null && !options.Value.AllowSignUps) return SignUpsClosed();
        user ??= (await accounts.CreateAsync(google.Email, password: null, emailConfirmed: true)).User;
        if (user is null) return Results.Problem("Google sign-in failed.", statusCode: StatusCodes.Status401Unauthorized);

        await LinkGoogleLoginAsync(user, google, users);
        await signIn.SignInAsync(user, isPersistent: true);
        return Results.NoContent();
    }

    // Only for local development: the app opens straight into the demo kitchen until the user logs out.
    private static async Task<IResult> SignInAsDemoAsync(
        IOptions<AccountOptions> options, IWebHostEnvironment env, DemoAccount demo, SignInManager<IdentityUser> signIn)
    {
        if (!DemoAutoSignInEnabled(options, env) || await demo.FindAsync() is not { } user) return Results.NotFound();
        await signIn.SignInAsync(user, isPersistent: true);
        return Results.NoContent();
    }

    private const string GoogleProvider = "Google";

    private static async Task LinkGoogleLoginAsync(IdentityUser user, GoogleIdentity google, UserManager<IdentityUser> users)
    {
        if (await users.FindByLoginAsync(GoogleProvider, google.Subject) is not null) return;
        await users.AddLoginAsync(user, new UserLoginInfo(GoogleProvider, google.Subject, GoogleProvider));
    }

    private static string? GoogleClientIdOf(IOptions<AccountOptions> options) =>
        string.IsNullOrWhiteSpace(options.Value.GoogleClientId) ? null : options.Value.GoogleClientId;

    private static bool DemoAutoSignInEnabled(IOptions<AccountOptions> options, IWebHostEnvironment env) =>
        options.Value.Demo.SignsInWithoutPassword(env);

    private static bool IsEmail(string email) => email.Length <= 254 && System.Net.Mail.MailAddress.TryCreate(email, out var parsed) && parsed.Address == email;

    // Linking Google to an account made with a typed, never proven email would let whoever typed it share the account.
    private static IResult EmailTakenByPassword() =>
        Results.Problem("This email already has an account. Log in with its password.", statusCode: StatusCodes.Status409Conflict);

    private static IResult SignUpsClosed() =>
        Results.Problem("New accounts can't be created here.", statusCode: StatusCodes.Status403Forbidden);

    private static IResult Invalid(string field, string message) =>
        Results.ValidationProblem(new Dictionary<string, string[]> { [field] = [message] });

    // Identity's error codes tell the web app which field to mark.
    private static Dictionary<string, string[]> ErrorsOf(IdentityResult result) =>
        result.Errors
            .GroupBy(e => e.Code.StartsWith("Password", StringComparison.Ordinal) ? "password" : "email")
            .ToDictionary(g => g.Key, g => g.Select(e => e.Description).ToArray());
}
