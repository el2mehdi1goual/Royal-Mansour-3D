using System.ComponentModel.DataAnnotations;

namespace RoyalMansour.Api.Dtos;

public class LoginRequest
{
    [Required, EmailAddress]
    public string Email { get; init; } = "";

    [Required]
    public string Password { get; init; } = "";
}
