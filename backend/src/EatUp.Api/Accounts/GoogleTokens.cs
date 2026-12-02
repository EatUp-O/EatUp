using Google.Apis.Auth;

namespace EatUp.Api.Accounts;

public record GoogleIdentity(string Subject, string Email, bool EmailVerified);

/// <summary>Checks a Google ID token; behind an interface so tests never call Google.</summary>
public interface IGoogleTokenValidator
{
    /// <summary>Null when the token is not a valid Google token for this app.</summary>
    Task<GoogleIdentity?> ValidateAsync(string idToken, string clientId);
}

public class GoogleTokenValidator : IGoogleTokenValidator
{
    public async Task<GoogleIdentity?> ValidateAsync(string idToken, string clientId)
    {
        try
        {
            var payload = await GoogleJsonWebSignature.ValidateAsync(idToken, new GoogleJsonWebSignature.ValidationSettings { Audience = [clientId] });
            return new GoogleIdentity(payload.Subject, payload.Email, payload.EmailVerified);
        }
        catch (InvalidJwtException)
        {
            return null;
        }
    }
}
