namespace RoyalMansour.Api.Models;

public class Floor
{
    public int Id { get; set; }
    public byte Number { get; set; }
    public FloorKind Kind { get; set; } = FloorKind.Rooms;
    public string Label { get; set; } = "";

    public ICollection<Unit> MainUnits { get; set; } = new List<Unit>();
    public ICollection<UnitFloor> UnitFloors { get; set; } = new List<UnitFloor>();
}
