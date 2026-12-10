namespace RoyalMansour.Api.Dtos;

public record UnitAvailabilityDto(string Number, bool Available, DateOnly CheckIn, DateOnly CheckOut);
