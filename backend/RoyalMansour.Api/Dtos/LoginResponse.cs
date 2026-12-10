namespace RoyalMansour.Api.Dtos;

public record LoginResponse(string Token, DateTime ExpiresAt, UserDto User);
