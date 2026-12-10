namespace RoyalMansour.Api.Dtos;

public record AvailabilityDto(
    bool Available,
    int RoomId,
    DateOnly CheckIn,
    DateOnly CheckOut,
    int Nights,
    int FreeUnits,
    decimal TotalPrice);
