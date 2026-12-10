using Microsoft.EntityFrameworkCore;
using RoyalMansour.Api.Models;

namespace RoyalMansour.Api.Data;

public class HotelDbContext(DbContextOptions<HotelDbContext> options) : DbContext(options)
{
    public DbSet<Floor> Floors => Set<Floor>();
    public DbSet<RoomCategory> RoomCategories => Set<RoomCategory>();
    public DbSet<Amenity> Amenities => Set<Amenity>();
    public DbSet<CategoryAmenity> CategoryAmenities => Set<CategoryAmenity>();
    public DbSet<Unit> Units => Set<Unit>();
    public DbSet<UnitFloor> UnitFloors => Set<UnitFloor>();
    public DbSet<Guest> Guests => Set<Guest>();
    public DbSet<Reservation> Reservations => Set<Reservation>();
    public DbSet<User> Users => Set<User>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<Floor>(e =>
        {
            e.HasIndex(x => x.Number).IsUnique();
            e.Property(x => x.Kind).HasConversion(new MappedEnumConverter<FloorKind>(EnumDbValues.FloorKinds)).HasMaxLength(10).IsRequired();
            e.Property(x => x.Label).HasMaxLength(80).IsRequired();
            e.ToTable(t =>
            {
                t.HasCheckConstraint("CK_Floors_Number", "[Number] BETWEEN 0 AND 23");
                t.HasCheckConstraint("CK_Floors_Kind", "[Kind] IN ('public','rooms')");
            });
        });

        b.Entity<RoomCategory>(e =>
        {
            e.HasIndex(x => x.Slug).IsUnique();
            e.Property(x => x.Slug).HasMaxLength(40).IsRequired();
            e.Property(x => x.Name).HasMaxLength(80).IsRequired();
            e.Property(x => x.GroupCode).HasConversion(new MappedEnumConverter<CategoryGroup>(EnumDbValues.CategoryGroups)).HasMaxLength(20).IsRequired();
            e.Property(x => x.Tagline).HasMaxLength(200);
            e.Property(x => x.BedDescription).HasMaxLength(80);
            e.Property(x => x.ViewDescription).HasMaxLength(80);
            e.Property(x => x.InteriorKit).HasConversion(new MappedEnumConverter<InteriorKit>(EnumDbValues.InteriorKits)).HasMaxLength(40).IsRequired();
            e.Property(x => x.PricePerNight).HasPrecision(10, 2);
            e.ToTable(t =>
            {
                t.HasCheckConstraint("CK_RoomCategories_Group", "[GroupCode] IN ('room','suite','signature','exceptional')");
                t.HasCheckConstraint("CK_RoomCategories_Price", "[PricePerNight] > 0");
                t.HasCheckConstraint("CK_RoomCategories_MaxGuests", "[MaxGuests] >= 1");
                t.HasCheckConstraint("CK_RoomCategories_InteriorKit", $"[InteriorKit] IN ({EnumDbValues.SqlList(EnumDbValues.InteriorKits)})");
            });
        });

        b.Entity<Amenity>(e =>
        {
            e.HasIndex(x => x.Label).IsUnique();
            e.Property(x => x.Label).HasMaxLength(120).IsRequired();
        });

        b.Entity<CategoryAmenity>(e =>
        {
            e.HasKey(x => new { x.CategoryId, x.AmenityId });
            e.HasOne(x => x.Category).WithMany(c => c.CategoryAmenities).HasForeignKey(x => x.CategoryId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.Amenity).WithMany(a => a.CategoryAmenities).HasForeignKey(x => x.AmenityId).OnDelete(DeleteBehavior.Cascade);
        });

        b.Entity<Unit>(e =>
        {
            e.HasIndex(x => x.Number).IsUnique();
            e.Property(x => x.Number).HasMaxLength(6).IsRequired();
            e.Property(x => x.Theme).HasConversion(new MappedEnumConverter<SuiteTheme>(EnumDbValues.SuiteThemes)).HasMaxLength(40);
            e.Property(x => x.IsActive).HasDefaultValue(true);
            e.ToTable(t => t.HasCheckConstraint("CK_Units_Theme", $"[Theme] IS NULL OR [Theme] IN ({EnumDbValues.SqlList(EnumDbValues.SuiteThemes)})"));
            e.HasOne(x => x.Category).WithMany(c => c.Units).HasForeignKey(x => x.CategoryId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.MainFloor).WithMany(f => f.MainUnits).HasForeignKey(x => x.MainFloorId).OnDelete(DeleteBehavior.Restrict);
        });

        b.Entity<UnitFloor>(e =>
        {
            e.HasKey(x => new { x.UnitId, x.FloorId });
            e.Property(x => x.LevelType).HasConversion(new MappedEnumConverter<FloorLevel>(EnumDbValues.FloorLevels)).HasMaxLength(10).IsRequired();
            e.HasOne(x => x.Unit).WithMany(u => u.UnitFloors).HasForeignKey(x => x.UnitId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.Floor).WithMany(f => f.UnitFloors).HasForeignKey(x => x.FloorId).OnDelete(DeleteBehavior.Restrict);
            e.ToTable(t => t.HasCheckConstraint("CK_UnitFloors_Level", "[LevelType] IN ('main','upper')"));
        });

        b.Entity<Guest>(e =>
        {
            e.HasIndex(x => x.Email).IsUnique();
            e.Property(x => x.FirstName).HasMaxLength(60).IsRequired();
            e.Property(x => x.LastName).HasMaxLength(60).IsRequired();
            e.Property(x => x.Email).HasMaxLength(120).IsRequired();
            e.Property(x => x.Phone).HasMaxLength(30).IsRequired();
            e.Property(x => x.CreatedAt).HasDefaultValueSql("SYSUTCDATETIME()");
        });

        b.Entity<Reservation>(e =>
        {
            e.HasIndex(x => x.ConfirmationCode).IsUnique();
            e.HasIndex(x => new { x.UnitId, x.CheckIn, x.CheckOut });
            e.Property(x => x.ConfirmationCode).HasMaxLength(10).IsFixedLength().IsRequired();
            e.Property(x => x.SpecialRequests).HasMaxLength(500);
            e.Property(x => x.TotalPrice).HasPrecision(12, 2);
            e.Property(x => x.Status).HasConversion(new MappedEnumConverter<ReservationStatus>(EnumDbValues.ReservationStatuses)).HasMaxLength(15).IsRequired();
            e.Property(x => x.CreatedAt).HasDefaultValueSql("SYSUTCDATETIME()");
            e.HasOne(x => x.Guest).WithMany(g => g.Reservations).HasForeignKey(x => x.GuestId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Unit).WithMany(u => u.Reservations).HasForeignKey(x => x.UnitId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Category).WithMany(c => c.Reservations).HasForeignKey(x => x.CategoryId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.HandledByUser).WithMany(u => u.HandledReservations).HasForeignKey(x => x.HandledByUserId).OnDelete(DeleteBehavior.SetNull);
            e.ToTable(t =>
            {
                t.HasCheckConstraint("CK_Reservations_Dates", "[CheckOut] > [CheckIn]");
                t.HasCheckConstraint("CK_Reservations_Adults", "[Adults] >= 1");
                t.HasCheckConstraint("CK_Reservations_Total", "[TotalPrice] >= 0");
                t.HasCheckConstraint("CK_Reservations_Status", "[Status] IN ('Pending','Confirmed','Cancelled')");
            });
        });

        b.Entity<User>(e =>
        {
            e.HasIndex(x => x.Email).IsUnique();
            e.Property(x => x.Email).HasMaxLength(120).IsRequired();
            e.Property(x => x.PasswordHash).HasMaxLength(255).IsRequired();
            e.Property(x => x.FullName).HasMaxLength(120).IsRequired();
            e.Property(x => x.Role).HasConversion(new MappedEnumConverter<UserRole>(EnumDbValues.UserRoles)).HasMaxLength(20).IsRequired();
            e.ToTable(t => t.HasCheckConstraint("CK_Users_Role", "[Role] IN ('Admin','Receptionniste')"));
        });
    }
}
