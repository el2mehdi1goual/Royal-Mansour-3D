using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RoyalMansour.Api.Auth;
using RoyalMansour.Api.Data;
using RoyalMansour.Api.Dtos;

namespace RoyalMansour.Api.Controllers;

[ApiController]
[Route("api/guests")]
[Authorize(Policy = Policies.Staff)]
public class GuestsController(HotelDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IEnumerable<GuestDto>> GetAll([FromQuery] string? search)
    {
        var query = db.Guests.AsNoTracking().Include(g => g.Reservations).AsQueryable();
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(g => g.LastName.Contains(term) || g.FirstName.Contains(term) || g.Email.Contains(term) || g.Phone.Contains(term));
        }

        var guests = await query.OrderBy(g => g.LastName).ThenBy(g => g.FirstName).ToListAsync();
        return guests.Select(g => g.ToDto());
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<GuestDetailDto>> GetById(int id)
    {
        var guest = await db.Guests.AsNoTracking()
            .Include(g => g.Reservations).ThenInclude(r => r.Category)
            .Include(g => g.Reservations).ThenInclude(r => r.Unit).ThenInclude(u => u.MainFloor)
            .Include(g => g.Reservations).ThenInclude(r => r.HandledByUser)
            .AsSplitQuery()
            .FirstOrDefaultAsync(g => g.Id == id);
        if (guest is null) return NotFound();

        var reservations = guest.Reservations.OrderByDescending(r => r.CheckIn).Select(r => r.ToDto()).ToList();
        return new GuestDetailDto(guest.ToDto(), reservations);
    }
}
