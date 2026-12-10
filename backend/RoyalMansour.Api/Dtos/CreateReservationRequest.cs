using System.ComponentModel.DataAnnotations;

namespace RoyalMansour.Api.Dtos;

public class CreateReservationRequest
{
    public DateOnly CheckIn { get; init; }
    public DateOnly CheckOut { get; init; }

    [Range(1, 8)]
    public byte Adults { get; init; } = 1;

    [Range(0, 8)]
    public byte Children { get; init; }

    [Range(1, int.MaxValue)]
    public int RoomId { get; init; }

    [MaxLength(6)]
    public string? UnitNumber { get; init; }

    [Required, MaxLength(60)]
    public string FirstName { get; init; } = "";

    [Required, MaxLength(60)]
    public string LastName { get; init; } = "";

    [Required, EmailAddress, MaxLength(120)]
    public string Email { get; init; } = "";

    [Required, MaxLength(30)]
    public string Phone { get; init; } = "";

    [MaxLength(500)]
    public string? SpecialRequests { get; init; }
}
