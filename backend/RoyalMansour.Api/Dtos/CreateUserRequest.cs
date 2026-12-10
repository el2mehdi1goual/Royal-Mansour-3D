using System.ComponentModel.DataAnnotations;
using RoyalMansour.Api.Models;

namespace RoyalMansour.Api.Dtos;

public class CreateUserRequest
{
    [Required, EmailAddress, MaxLength(120)]
    public string Email { get; init; } = "";

    [Required, MaxLength(120)]
    public string FullName { get; init; } = "";

    [Required, MinLength(8), MaxLength(100)]
    public string Password { get; init; } = "";

    public UserRole Role { get; init; } = UserRole.Receptionniste;
}
