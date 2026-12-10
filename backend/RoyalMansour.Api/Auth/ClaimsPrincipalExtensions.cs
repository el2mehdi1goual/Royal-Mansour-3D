using System.Security.Claims;
using RoyalMansour.Api.Models;

namespace RoyalMansour.Api.Auth;

public static class ClaimsPrincipalExtensions
{
    public static int? UserId(this ClaimsPrincipal user) =>
        int.TryParse(user.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : null;

    public static bool IsStaff(this ClaimsPrincipal user) =>
        user.IsInRole(nameof(UserRole.Admin)) || user.IsInRole(nameof(UserRole.Receptionniste));
}
