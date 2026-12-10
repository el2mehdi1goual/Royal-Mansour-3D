namespace RoyalMansour.Api.Dtos;

public record UnitDto(
    string Number,
    byte Floor,
    IReadOnlyList<byte> Floors,
    int CategoryId,
    string CategorySlug,
    string CategoryName,
    string? Theme,
    bool IsActive);
