namespace RoyalMansour.Api.Dtos;

public record GuestDto(int Id, string FirstName, string LastName, string Email, string Phone, DateTime CreatedAt, int ReservationCount);
