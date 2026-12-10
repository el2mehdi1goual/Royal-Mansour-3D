namespace RoyalMansour.Api.Models;

public class UnitFloor
{
    public int UnitId { get; set; }
    public Unit Unit { get; set; } = null!;
    public int FloorId { get; set; }
    public Floor Floor { get; set; } = null!;
    public FloorLevel LevelType { get; set; } = FloorLevel.Main;
}
