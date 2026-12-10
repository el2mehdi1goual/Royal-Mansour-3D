namespace RoyalMansour.Api.Models;

public class Amenity
{
    public int Id { get; set; }
    public string Label { get; set; } = "";

    public ICollection<CategoryAmenity> CategoryAmenities { get; set; } = new List<CategoryAmenity>();
}
