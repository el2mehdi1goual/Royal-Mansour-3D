namespace RoyalMansour.Api.Models;

public class Floor
{
    public int Id { get; set; }
    public byte Number { get; set; }
    public string Kind { get; set; } = "rooms";
    public string Label { get; set; } = "";

    public ICollection<Unit> MainUnits { get; set; } = new List<Unit>();
    public ICollection<UnitFloor> UnitFloors { get; set; } = new List<UnitFloor>();
}

public class RoomCategory
{
    public int Id { get; set; }
    public string Slug { get; set; } = "";
    public string Name { get; set; } = "";
    public string GroupCode { get; set; } = "room";
    public string Tagline { get; set; } = "";
    public int SurfaceM2 { get; set; }
    public byte MaxGuests { get; set; }
    public string BedDescription { get; set; } = "";
    public string ViewDescription { get; set; } = "";
    public decimal PricePerNight { get; set; }
    public string InteriorKit { get; set; } = "";
    public byte Bedrooms { get; set; } = 1;

    public ICollection<Unit> Units { get; set; } = new List<Unit>();
    public ICollection<CategoryAmenity> CategoryAmenities { get; set; } = new List<CategoryAmenity>();
    public ICollection<Reservation> Reservations { get; set; } = new List<Reservation>();
}

public class Amenity
{
    public int Id { get; set; }
    public string Label { get; set; } = "";

    public ICollection<CategoryAmenity> CategoryAmenities { get; set; } = new List<CategoryAmenity>();
}

public class CategoryAmenity
{
    public int CategoryId { get; set; }
    public RoomCategory Category { get; set; } = null!;
    public int AmenityId { get; set; }
    public Amenity Amenity { get; set; } = null!;
}

public class Unit
{
    public int Id { get; set; }
    public string Number { get; set; } = "";
    public int CategoryId { get; set; }
    public RoomCategory Category { get; set; } = null!;
    public int MainFloorId { get; set; }
    public Floor MainFloor { get; set; } = null!;
    public string? Theme { get; set; }
    public bool IsActive { get; set; } = true;

    public ICollection<UnitFloor> UnitFloors { get; set; } = new List<UnitFloor>();
    public ICollection<Reservation> Reservations { get; set; } = new List<Reservation>();
}

public class UnitFloor
{
    public int UnitId { get; set; }
    public Unit Unit { get; set; } = null!;
    public int FloorId { get; set; }
    public Floor Floor { get; set; } = null!;
    public string LevelType { get; set; } = "main";
}

public class Guest
{
    public int Id { get; set; }
    public string FirstName { get; set; } = "";
    public string LastName { get; set; } = "";
    public string Email { get; set; } = "";
    public string Phone { get; set; } = "";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<Reservation> Reservations { get; set; } = new List<Reservation>();
}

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
    public string Status { get; set; } = "Confirmed";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public int? HandledByUserId { get; set; }
    public User? HandledByUser { get; set; }
}

public class User
{
    public int Id { get; set; }
    public string Email { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    public string FullName { get; set; } = "";
    public string Role { get; set; } = "Receptionniste";

    public ICollection<Reservation> HandledReservations { get; set; } = new List<Reservation>();
}
