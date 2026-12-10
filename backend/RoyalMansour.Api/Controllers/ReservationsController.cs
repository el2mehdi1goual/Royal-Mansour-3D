using System.Data;
using System.Security.Cryptography;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RoyalMansour.Api.Auth;
using RoyalMansour.Api.Data;
using RoyalMansour.Api.Dtos;
using RoyalMansour.Api.Models;
using RoyalMansour.Api.Services;

namespace RoyalMansour.Api.Controllers;

[ApiController]
[Route("api/reservations")]
public class ReservationsController(HotelDbContext db, AvailabilityService availability) : ControllerBase
{
    private const string CodeAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    private IQueryable<Reservation> Reservations => db.Reservations
        .Include(r => r.Guest)
        .Include(r => r.Category)
        .Include(r => r.Unit).ThenInclude(u => u.MainFloor)
        .Include(r => r.HandledByUser);

    [HttpPost]
    public async Task<ActionResult<ReservationDto>> Create(CreateReservationRequest request)
    {
        if (AvailabilityService.CheckDates(request.CheckIn, request.CheckOut) is { } error)
            return Problem(error, statusCode: StatusCodes.Status400BadRequest);

        var category = await db.RoomCategories.FirstOrDefaultAsync(c => c.Id == request.RoomId);
        if (category is null) return Problem("Catégorie de chambre inconnue.", statusCode: StatusCodes.Status400BadRequest);
        if (request.Adults + request.Children > category.MaxGuests)
            return Problem($"Cette catégorie accueille {category.MaxGuests} personnes maximum.", statusCode: StatusCodes.Status400BadRequest);

        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable);

        var free = availability.FreeUnits(request.CheckIn, request.CheckOut).Where(u => u.CategoryId == category.Id);
        var unit = string.IsNullOrWhiteSpace(request.UnitNumber)
            ? await free.OrderBy(u => u.MainFloor.Number).ThenBy(u => u.Number).FirstOrDefaultAsync()
            : await free.FirstOrDefaultAsync(u => u.Number == request.UnitNumber);
        if (unit is null)
            return Problem("Aucune chambre de cette catégorie n'est libre à ces dates.", statusCode: StatusCodes.Status409Conflict);

        var email = request.Email.Trim().ToLowerInvariant();
        var guest = await db.Guests.FirstOrDefaultAsync(g => g.Email == email);
        if (guest is null)
        {
            guest = new Guest { Email = email };
            db.Guests.Add(guest);
        }
        guest.FirstName = request.FirstName.Trim();
        guest.LastName = request.LastName.Trim();
        guest.Phone = request.Phone.Trim();

        var reservation = new Reservation
        {
            ConfirmationCode = await NewCodeAsync(),
            Guest = guest,
            UnitId = unit.Id,
            CategoryId = category.Id,
            CheckIn = request.CheckIn,
            CheckOut = request.CheckOut,
            Adults = request.Adults,
            Children = request.Children,
            SpecialRequests = string.IsNullOrWhiteSpace(request.SpecialRequests) ? null : request.SpecialRequests.Trim(),
            TotalPrice = AvailabilityService.Total(category.PricePerNight, request.CheckOut.DayNumber - request.CheckIn.DayNumber),
            Status = ReservationStatus.Confirmed,
            HandledByUserId = User.IsStaff() ? User.UserId() : null,
        };
        db.Reservations.Add(reservation);
        await db.SaveChangesAsync();
        await transaction.CommitAsync();

        var created = await Reservations.AsNoTracking().FirstAsync(r => r.Id == reservation.Id);
        return CreatedAtAction(nameof(GetByCode), new { code = created.ConfirmationCode }, created.ToDto());
    }

    [HttpGet("{code}")]
    public async Task<ActionResult<ReservationDto>> GetByCode(string code, [FromQuery] string? email)
    {
        var reservation = await FindForCallerAsync(code, email);
        return reservation is null ? NotFound() : reservation.ToDto();
    }

    [HttpPost("{code}/cancel")]
    public async Task<ActionResult<ReservationDto>> Cancel(string code, CancelReservationRequest request)
    {
        var reservation = await FindForCallerAsync(code, request.Email);
        if (reservation is null) return NotFound();
        if (reservation.Status == ReservationStatus.Cancelled)
            return Problem("Cette réservation est déjà annulée.", statusCode: StatusCodes.Status409Conflict);
        if (!User.IsStaff() && reservation.CheckIn <= DateOnly.FromDateTime(DateTime.Today))
            return Problem("Le séjour a déjà commencé : contactez la réception.", statusCode: StatusCodes.Status409Conflict);

        reservation.Status = ReservationStatus.Cancelled;
        if (User.IsStaff()) reservation.HandledByUserId = User.UserId();
        await db.SaveChangesAsync();
        return reservation.ToDto();
    }

    [HttpGet]
    [Authorize(Policy = Policies.Staff)]
    public async Task<IEnumerable<ReservationDto>> GetAll(
        [FromQuery] ReservationStatus? status, [FromQuery] DateOnly? from, [FromQuery] DateOnly? to, [FromQuery] string? search)
    {
        var query = Reservations.AsNoTracking();
        if (status is { } s) query = query.Where(r => r.Status == s);
        if (from is { } f) query = query.Where(r => r.CheckOut > f);
        if (to is { } t) query = query.Where(r => r.CheckIn < t);
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(r => r.ConfirmationCode.Contains(term) || r.Guest.LastName.Contains(term)
                || r.Guest.Email.Contains(term) || r.Unit.Number == term);
        }

        var list = await query.OrderBy(r => r.CheckIn).ThenBy(r => r.Id).ToListAsync();
        return list.Select(r => r.ToDto());
    }

    [HttpPatch("{id:int}/status")]
    [Authorize(Policy = Policies.Staff)]
    public async Task<ActionResult<ReservationDto>> UpdateStatus(int id, UpdateStatusRequest request)
    {
        var reservation = await Reservations.FirstOrDefaultAsync(r => r.Id == id);
        if (reservation is null) return NotFound();
        if (reservation.Status == ReservationStatus.Cancelled && request.Status != ReservationStatus.Cancelled)
            return Problem("Une réservation annulée ne peut pas être réactivée.", statusCode: StatusCodes.Status409Conflict);

        reservation.Status = request.Status;
        reservation.HandledByUserId = User.UserId();
        await db.SaveChangesAsync();
        await db.Entry(reservation).Reference(r => r.HandledByUser).LoadAsync();
        return reservation.ToDto();
    }

    private async Task<Reservation?> FindForCallerAsync(string code, string? email)
    {
        var normalizedCode = code.Trim().ToUpperInvariant();
        var reservation = await Reservations.FirstOrDefaultAsync(r => r.ConfirmationCode == normalizedCode);
        if (reservation is null) return null;
        if (User.IsStaff()) return reservation;
        return string.Equals(reservation.Guest.Email, email?.Trim(), StringComparison.OrdinalIgnoreCase) ? reservation : null;
    }

    private async Task<string> NewCodeAsync()
    {
        while (true)
        {
            var code = "RMC-" + new string(RandomNumberGenerator.GetItems<char>(CodeAlphabet, 6));
            if (!await db.Reservations.AnyAsync(r => r.ConfirmationCode == code)) return code;
        }
    }
}
