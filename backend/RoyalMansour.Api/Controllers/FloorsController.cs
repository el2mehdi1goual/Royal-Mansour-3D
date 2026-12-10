using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RoyalMansour.Api.Data;
using RoyalMansour.Api.Dtos;

namespace RoyalMansour.Api.Controllers;

[ApiController]
[Route("api/floors")]
public class FloorsController(HotelDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IEnumerable<FloorDto>> GetAll()
    {
        var floors = await db.Floors.AsNoTracking()
            .OrderBy(f => f.Number)
            .Select(f => new { Floor = f, Count = f.UnitFloors.Count })
            .ToListAsync();
        return floors.Select(x => x.Floor.ToDto(x.Count));
    }

    [HttpGet("{number:int}")]
    public async Task<ActionResult<FloorDetailDto>> GetByNumber(int number)
    {
        var floor = await db.Floors.AsNoTracking().FirstOrDefaultAsync(f => f.Number == number);
        if (floor is null) return NotFound();

        var units = await db.Units.AsNoTracking()
            .Include(u => u.Category)
            .Include(u => u.MainFloor)
            .Include(u => u.UnitFloors).ThenInclude(f => f.Floor)
            .Where(u => u.UnitFloors.Any(f => f.FloorId == floor.Id))
            .OrderBy(u => u.Number)
            .AsSplitQuery()
            .ToListAsync();

        var summary = floor.ToDto(units.Count);
        return new FloorDetailDto(summary.Number, summary.Kind, summary.Label, units.Select(u => u.ToDto()).ToList());
    }
}
