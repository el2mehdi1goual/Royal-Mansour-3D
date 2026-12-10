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
[Route("api/rooms")]
public class RoomsController(HotelDbContext db, AvailabilityService availability) : ControllerBase
{
    private IQueryable<RoomCategory> Rooms => db.RoomCategories
        .Include(c => c.Units)
        .Include(c => c.CategoryAmenities).ThenInclude(a => a.Amenity)
        .AsSplitQuery();

    [HttpGet]
    public async Task<IEnumerable<RoomDto>> GetAll()
    {
        var rooms = await Rooms.AsNoTracking().OrderBy(c => c.PricePerNight).ToListAsync();
        return rooms.Select(c => c.ToDto());
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<RoomDto>> GetById(int id)
    {
        var room = await Rooms.AsNoTracking().FirstOrDefaultAsync(c => c.Id == id);
        return room is null ? NotFound() : room.ToDto();
    }

    [HttpGet("{slug}")]
    public async Task<ActionResult<RoomDto>> GetBySlug(string slug)
    {
        var room = await Rooms.AsNoTracking().FirstOrDefaultAsync(c => c.Slug == slug);
        return room is null ? NotFound() : room.ToDto();
    }

    [HttpGet("{id:int}/availability")]
    public async Task<ActionResult<AvailabilityDto>> GetAvailability(int id, [FromQuery] DateOnly checkIn, [FromQuery] DateOnly checkOut)
    {
        if (AvailabilityService.CheckDates(checkIn, checkOut) is { } error)
            return Problem(error, statusCode: StatusCodes.Status400BadRequest);

        var room = await db.RoomCategories.AsNoTracking().FirstOrDefaultAsync(c => c.Id == id);
        if (room is null) return NotFound();

        var free = await availability.FreeUnits(checkIn, checkOut).CountAsync(u => u.CategoryId == id);
        var nights = checkOut.DayNumber - checkIn.DayNumber;
        return new AvailabilityDto(free > 0, id, checkIn, checkOut, nights, free, AvailabilityService.Total(room.PricePerNight, nights));
    }

    [HttpPut("{id:int}")]
    [Authorize(Policy = Policies.Admin)]
    public async Task<ActionResult<RoomDto>> Update(int id, RoomUpdateRequest request)
    {
        var room = await Rooms.FirstOrDefaultAsync(c => c.Id == id);
        if (room is null) return NotFound();

        if (request.Tagline is not null) room.Tagline = request.Tagline;
        if (request.PricePerNight is { } price) room.PricePerNight = price;
        await db.SaveChangesAsync();
        return room.ToDto();
    }
}
