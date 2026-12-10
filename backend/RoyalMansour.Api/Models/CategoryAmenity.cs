namespace RoyalMansour.Api.Models;

public class CategoryAmenity
{
    public int CategoryId { get; set; }
    public RoomCategory Category { get; set; } = null!;
    public int AmenityId { get; set; }
    public Amenity Amenity { get; set; } = null!;
}
