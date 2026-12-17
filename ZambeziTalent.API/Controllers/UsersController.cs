using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ZambeziTalent.API.Data;

namespace ZambeziTalent.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class UsersController : ControllerBase
{
    private readonly AppDbContext _db;

    public UsersController(AppDbContext db)
    {
        _db = db;
    }

    // ADMIN: Retrieve the user directory.
    [HttpGet]
    public async Task<IActionResult> GetUsers()
    {
        var users = await _db.Users
            .Select(u => new
            {
                u.Id,
                u.FullName,
                u.Email,
                u.Role,
                u.Position,
                u.Province,
                u.Sport,
                u.Bio,
                u.Age,
                u.Height,
                u.CreatedAt,
                u.IsVerified
            })
            .ToListAsync();

        return Ok(users);
    }

    // ADMIN: Verify a user.
    [HttpPost("{id}/verify")]
    public async Task<IActionResult> Verify(int id)
    {
        var user = await _db.Users.FindAsync(id);

        if (user == null)
            return NotFound("User not found.");

        if (user.Role != "Talent" && user.Role != "Scout")
            return BadRequest("Only Talent and Scout accounts can be verified.");

        user.IsVerified = true;

        await _db.SaveChangesAsync();

        return Ok(new
        {
            user.Id,
            user.FullName,
            user.Email,
            user.IsVerified
        });
    }

    // ADMIN: Remove verification.
    [HttpPost("{id}/unverify")]
    public async Task<IActionResult> Unverify(int id)
    {
        var user = await _db.Users.FindAsync(id);

        if (user == null)
            return NotFound("User not found.");

        if (user.Role != "Talent" && user.Role != "Scout")
            return BadRequest("Only Talent and Scout accounts can be unverified.");

        user.IsVerified = false;

        await _db.SaveChangesAsync();

        return Ok(new
        {
            user.Id,
            user.FullName,
            user.Email,
            user.IsVerified
        });
    }

    // ADMIN: Promote a user to Admin.
    [HttpPost("{id}/make-admin")]
    public async Task<IActionResult> MakeAdmin(int id)
    {
        var user = await _db.Users.FindAsync(id);

        if (user == null)
            return NotFound("User not found.");

        if (user.Role != "Talent" && user.Role != "Scout")
            return BadRequest("Only Talent and Scout accounts can be promoted to Admin.");

        user.Role = "Admin";

        await _db.SaveChangesAsync();

        return Ok(new
        {
            user.Id,
            user.FullName,
            user.Email,
            user.Role
        });
    }
}
