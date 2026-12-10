namespace RoyalMansour.Api.Dtos;

public record RoomDto(
    int Id,
    string Slug,
    string Name,
    string Group,
    string Interior,
    string Tagline,
    int Size,
    byte MaxGuests,
    string Bed,
    string View,
    decimal PricePerNight,
    byte Bedrooms,
    int Count,
    IReadOnlyList<string> Amenities);
