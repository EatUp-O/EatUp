namespace EatUp.Api.Accounts;

/// <summary>The "Accounts" configuration section.</summary>
public class AccountOptions
{
    public const string Section = "Accounts";

    /// <summary>Off on the public demo, so strangers can't create accounts there.</summary>
    public bool AllowSignUps { get; set; } = true;

    /// <summary>Optional; Google sign-in only appears when it is set.</summary>
    public string? GoogleClientId { get; set; }

    public DemoAccountOptions Demo { get; set; } = new();
}

/// <summary>The account that holds the demo food. Its login comes from configuration, never from the repo outside local development.</summary>
public class DemoAccountOptions
{
    public string? Email { get; set; }
    public string? Password { get; set; }
    /// <summary>Signs the browser in as the demo account without a password. Honoured only in Development.</summary>
    public bool AutoSignIn { get; set; }

    public bool HasEmail => !string.IsNullOrWhiteSpace(Email);
    public bool HasPassword => !string.IsNullOrEmpty(Password);

    /// <summary>Signing in without a password, which locally needs no password in the repo.</summary>
    public bool SignsInWithoutPassword(IHostEnvironment env) => env.IsDevelopment() && AutoSignIn && HasEmail;

    /// <summary>Outside local development the demo account needs both an email and a password from the host.</summary>
    public bool IsConfigured(IHostEnvironment env) => HasEmail && (HasPassword || SignsInWithoutPassword(env));

    /// <summary>Only one of the two set is a typo on the host, not a choice.</summary>
    public bool IsHalfConfigured(IHostEnvironment env) => (HasEmail || HasPassword) && !IsConfigured(env);
}
