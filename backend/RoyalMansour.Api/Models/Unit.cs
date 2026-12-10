namespace RoyalMansour.Api.Models;

public class Unit
{
    public int Id { get; set; }
    public string Number { get; set; } = "";
    public int CategoryId { get; set; }
    public RoomCategory Category { get; set; } = null!;
    public int MainFloorId { get; set; }
    public Floor MainFloor { get; set; } = null!;
    public SuiteTheme? Theme { get; set; }
    public bool IsActive { get; set; } = true;

    public ICollection<UnitFloor> UnitFloors { get; set; } = new List<UnitFloor>();
    public ICollection<Reservation> Reservations { get; set; } = new List<Reservation>();
}
