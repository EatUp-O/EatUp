using System.Security.Claims;

namespace EatUp.Api.Accounts;

/// <summary>The account whose data this scope may see: the signed-in user, or the one a background task acts for.</summary>
public class CurrentUser(IHttpContextAccessor http)
{
    private string? _actingFor;

    public string? Id => _actingFor ?? http.HttpContext?.User.FindFirstValue(ClaimTypes.NameIdentifier);

    public void ActFor(string userId) => _actingFor = userId;
}
