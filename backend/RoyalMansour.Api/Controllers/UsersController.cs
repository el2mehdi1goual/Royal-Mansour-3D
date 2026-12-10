using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RoyalMansour.Api.Auth;
using RoyalMansour.Api.Data;
using RoyalMansour.Api.Dtos;
using RoyalMansour.Api.Models;

namespace RoyalMansour.Api.Controllers;

[ApiController]
[Route("api/users")]
[Authorize(Policy = Policies.Admin)]
public class UsersController(HotelDbContext db, IPasswordHasher<User> hasher) : ControllerBase
{
    [HttpGet]
    public async Task<IEnumerable<UserDto>> GetAll()
    {
        var users = await db.Users.AsNoTracking().OrderBy(u => u.FullName).ToListAsync();
        return users.Select(u => u.ToDto());
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<UserDto>> GetById(int id)
    {
        var user = await db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == id);
        return user is null ? NotFound() : user.ToDto();
    }

    [HttpPost]
    public async Task<ActionResult<UserDto>> Create(CreateUserRequest request)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        if (await db.Users.AnyAsync(u => u.Email == email))
            return Problem("Un compte existe déjà avec cet e-mail.", statusCode: StatusCodes.Status409Conflict);

        var user = new User { Email = email, FullName = request.FullName.Trim(), Role = request.Role };
        user.PasswordHash = hasher.HashPassword(user, request.Password);
        db.Users.Add(user);
        await db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetById), new { id = user.Id }, user.ToDto());
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<UserDto>> Update(int id, UpdateUserRequest request)
    {
        var user = await db.Users.FirstOrDefaultAsync(u => u.Id == id);
        if (user is null) return NotFound();
        if (request.Role is { } role && role != UserRole.Admin && user.Role == UserRole.Admin && await IsLastAdminAsync(user.Id))
            return Problem("Il doit rester au moins un administrateur.", statusCode: StatusCodes.Status409Conflict);

        if (!string.IsNullOrWhiteSpace(request.FullName)) user.FullName = request.FullName.Trim();
        if (request.Role is { } newRole) user.Role = newRole;
        if (!string.IsNullOrEmpty(request.Password)) user.PasswordHash = hasher.HashPassword(user, request.Password);
        await db.SaveChangesAsync();
        return user.ToDto();
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var user = await db.Users.FirstOrDefaultAsync(u => u.Id == id);
        if (user is null) return NotFound();
        if (user.Id == User.UserId())
            return Problem("Vous ne pouvez pas supprimer votre propre compte.", statusCode: StatusCodes.Status409Conflict);
        if (user.Role == UserRole.Admin && await IsLastAdminAsync(user.Id))
            return Problem("Il doit rester au moins un administrateur.", statusCode: StatusCodes.Status409Conflict);

        db.Users.Remove(user);
        await db.SaveChangesAsync();
        return NoContent();
    }

    private async Task<bool> IsLastAdminAsync(int userId) =>
        !await db.Users.AnyAsync(u => u.Role == UserRole.Admin && u.Id != userId);
}
