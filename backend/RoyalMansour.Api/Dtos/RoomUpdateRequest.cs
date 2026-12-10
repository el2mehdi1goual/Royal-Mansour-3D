using System.ComponentModel.DataAnnotations;

namespace RoyalMansour.Api.Dtos;

public class RoomUpdateRequest
{
    [MaxLength(200)]
    public string? Tagline { get; init; }

    [Range(1, 10_000_000)]
    public decimal? PricePerNight { get; init; }
}
