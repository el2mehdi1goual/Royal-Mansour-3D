namespace RoyalMansour.Api.Models;

public class Reservation
{
    public int Id { get; set; }
    public string ConfirmationCode { get; set; } = "";
    public int GuestId { get; set; }
    public Guest Guest { get; set; } = null!;
    public int UnitId { get; set; }
    public Unit Unit { get; set; } = null!;
    public int CategoryId { get; set; }
    public RoomCategory Category { get; set; } = null!;
    public DateOnly CheckIn { get; set; }
    public DateOnly CheckOut { get; set; }
    public byte Adults { get; set; } = 1;
    public byte Children { get; set; }
    public string? SpecialRequests { get; set; }
    public decimal TotalPrice { get; set; }
    public ReservationStatus Status { get; set; } = ReservationStatus.Confirmed;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public int? HandledByUserId { get; set; }
    public User? HandledByUser { get; set; }
}
