using RoyalMansour.Api.Models;

namespace RoyalMansour.Api.Dtos;

public static class DtoMapper
{
    public static RoomDto ToDto(this RoomCategory c) => new(
        c.Id,
        c.Slug,
        c.Name,
        EnumDbValues.CategoryGroups[c.GroupCode],
        EnumDbValues.InteriorKits[c.InteriorKit],
        c.Tagline,
        c.SurfaceM2,
        c.MaxGuests,
        c.BedDescription,
        c.ViewDescription,
        c.PricePerNight,
        c.Bedrooms,
        c.Units.Count(u => u.IsActive),
        c.CategoryAmenities.OrderBy(a => a.AmenityId).Select(a => a.Amenity.Label).ToList());

    public static FloorDto ToDto(this Floor f, int unitCount) =>
        new(f.Number, EnumDbValues.FloorKinds[f.Kind], f.Label, unitCount);

    public static UnitDto ToDto(this Unit u) => new(
        u.Number,
        u.MainFloor.Number,
        u.UnitFloors.Select(f => f.Floor.Number).OrderBy(n => n).ToList(),
        u.CategoryId,
        u.Category.Slug,
        u.Category.Name,
        u.Theme is { } theme ? EnumDbValues.SuiteThemes[theme] : null,
        u.IsActive);

    public static ReservationDto ToDto(this Reservation r) => new(
        r.Id,
        r.ConfirmationCode,
        r.Status,
        r.CheckIn,
        r.CheckOut,
        r.CheckOut.DayNumber - r.CheckIn.DayNumber,
        r.Adults,
        r.Children,
        r.CategoryId,
        r.Category.Name,
        r.Unit.Number,
        r.Unit.MainFloor.Number,
        r.Guest.FirstName,
        r.Guest.LastName,
        r.Guest.Email,
        r.Guest.Phone,
        r.SpecialRequests,
        r.TotalPrice,
        r.CreatedAt,
        r.HandledByUser?.FullName);

    public static GuestDto ToDto(this Guest g) =>
        new(g.Id, g.FirstName, g.LastName, g.Email, g.Phone, g.CreatedAt, g.Reservations.Count);

    public static UserDto ToDto(this User u) => new(u.Id, u.Email, u.FullName, u.Role);
}
