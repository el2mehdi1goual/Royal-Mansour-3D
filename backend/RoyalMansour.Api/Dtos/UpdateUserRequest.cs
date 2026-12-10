using System.ComponentModel.DataAnnotations;
using RoyalMansour.Api.Models;

namespace RoyalMansour.Api.Dtos;

public class UpdateUserRequest
{
    [MaxLength(120)]
    public string? FullName { get; init; }

    [MinLength(8), MaxLength(100)]
    public string? Password { get; init; }

    public UserRole? Role { get; init; }
}
