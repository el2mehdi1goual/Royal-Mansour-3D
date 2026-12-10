namespace RoyalMansour.Api.Models;

public class RoomCategory
{
    public int Id { get; set; }
    public string Slug { get; set; } = "";
    public string Name { get; set; } = "";
    public CategoryGroup GroupCode { get; set; } = CategoryGroup.Room;
    public string Tagline { get; set; } = "";
    public int SurfaceM2 { get; set; }
    public byte MaxGuests { get; set; }
    public string BedDescription { get; set; } = "";
    public string ViewDescription { get; set; } = "";
    public decimal PricePerNight { get; set; }
    public InteriorKit InteriorKit { get; set; } = InteriorKit.Deluxe;
    public byte Bedrooms { get; set; } = 1;

    public ICollection<Unit> Units { get; set; } = new List<Unit>();
    public ICollection<CategoryAmenity> CategoryAmenities { get; set; } = new List<CategoryAmenity>();
    public ICollection<Reservation> Reservations { get; set; } = new List<Reservation>();
}
