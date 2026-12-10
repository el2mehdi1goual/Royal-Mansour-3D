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
[Route("api/units")]
public class UnitsController(HotelDbContext db, AvailabilityService availability) : ControllerBase
{
    private IQueryable<Unit> Units => db.Units
        .Include(u => u.Category)
        .Include(u => u.MainFloor)
        .Include(u => u.UnitFloors).ThenInclude(f => f.Floor)
        .AsSplitQuery();

    [HttpGet]
    public async Task<IEnumerable<UnitDto>> GetAll([FromQuery] int? floor, [FromQuery] int? categoryId)
    {
        var query = Units.AsNoTracking();
        if (floor is { } f) query = query.Where(u => u.UnitFloors.Any(x => x.Floor.Number == f));
        if (categoryId is { } c) query = query.Where(u => u.CategoryId == c);

        var units = await query.ToListAsync();
        return units.OrderBy(u => u.MainFloor.Number).ThenBy(u => u.Number).Select(u => u.ToDto());
    }

    [HttpGet("{number}")]
    public async Task<ActionResult<UnitDto>> GetByNumber(string number)
    {
        var unit = await Units.AsNoTracking().FirstOrDefaultAsync(u => u.Number == number);
        return unit is null ? NotFound() : unit.ToDto();
    }

    [HttpGet("{number}/availability")]
    public async Task<ActionResult<UnitAvailabilityDto>> GetAvailability(string number, [FromQuery] DateOnly checkIn, [FromQuery] DateOnly checkOut)
    {
        if (AvailabilityService.CheckDates(checkIn, checkOut) is { } error)
            return Problem(error, statusCode: StatusCodes.Status400BadRequest);
        if (!await db.Units.AnyAsync(u => u.Number == number)) return NotFound();

        var free = await availability.FreeUnits(checkIn, checkOut).AnyAsync(u => u.Number == number);
        return new UnitAvailabilityDto(number, free, checkIn, checkOut);
    }

    [HttpPatch("{number}/active")]
    [Authorize(Policy = Policies.Admin)]
    public async Task<ActionResult<UnitDto>> SetActive(string number, UnitActiveRequest request)
    {
        var unit = await Units.FirstOrDefaultAsync(u => u.Number == number);
        if (unit is null) return NotFound();

        unit.IsActive = request.IsActive;
        await db.SaveChangesAsync();
        return unit.ToDto();
    }
}
