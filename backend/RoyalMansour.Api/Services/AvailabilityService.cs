using RoyalMansour.Api.Data;
using RoyalMansour.Api.Models;

namespace RoyalMansour.Api.Services;

public class AvailabilityService(HotelDbContext db)
{
    public const decimal TaxRate = 0.10m;
    public const int MaxNights = 60;

    public IQueryable<Unit> FreeUnits(DateOnly checkIn, DateOnly checkOut) =>
        db.Units.Where(u => u.IsActive && !u.Reservations.Any(r =>
            r.Status != ReservationStatus.Cancelled && r.CheckIn < checkOut && checkIn < r.CheckOut));

    public static decimal Total(decimal pricePerNight, int nights)
    {
        var subtotal = pricePerNight * nights;
        return subtotal + Math.Round(subtotal * TaxRate, 0, MidpointRounding.AwayFromZero);
    }

    public static string? CheckDates(DateOnly checkIn, DateOnly checkOut)
    {
        var today = DateOnly.FromDateTime(DateTime.Today);
        if (checkIn < today) return "La date d'arrivée est déjà passée.";
        if (checkOut <= checkIn) return "La date de départ doit être après la date d'arrivée.";
        if (checkOut.DayNumber - checkIn.DayNumber > MaxNights) return $"Un séjour ne peut pas dépasser {MaxNights} nuits.";
        return null;
    }
}
