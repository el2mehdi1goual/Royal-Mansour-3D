using RoyalMansour.Api.Models;

namespace RoyalMansour.Api.Dtos;

public record UserDto(int Id, string Email, string FullName, UserRole Role);
