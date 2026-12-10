using RoyalMansour.Api.Models;

namespace RoyalMansour.Api.Dtos;

public record ReservationDto(
    int Id,
    string ConfirmationCode,
    ReservationStatus Status,
    DateOnly CheckIn,
    DateOnly CheckOut,
    int Nights,
    byte Adults,
    byte Children,
    int RoomId,
    string RoomName,
    string UnitNumber,
    byte Floor,
    string FirstName,
    string LastName,
    string Email,
    string Phone,
    string? SpecialRequests,
    decimal TotalPrice,
    DateTime CreatedAt,
    string? HandledBy);
