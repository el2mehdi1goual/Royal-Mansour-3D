using System.ComponentModel.DataAnnotations;

namespace RoyalMansour.Api.Auth;

public class JwtOptions
{
    public const string Section = "Jwt";

    [Required]
    public string Issuer { get; init; } = "";

    [Required]
    public string Audience { get; init; } = "";

    [Required, MinLength(32)]
    public string Key { get; init; } = "";

    [Range(5, 1440)]
    public int ExpiresMinutes { get; init; } = 480;
}
