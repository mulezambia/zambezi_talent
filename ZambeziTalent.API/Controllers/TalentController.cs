using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ZambeziTalent.API.Data;

namespace ZambeziTalent.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class TalentController : ControllerBase
{
    private readonly AppDbContext _context;

    public TalentController(AppDbContext context)
    {
        _context = context;
    }

    // PUBLIC: Retrieve Talent profiles without exposing email addresses.
    [AllowAnonymous]
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var talents = await _context.Users
            .Where(u => u.Role == "Talent")
            .Select(u => new
            {
                u.Id,
                u.FullName,
                u.Sport,
                u.Position,
                u.Province,
                u.Age,
                u.Height,
                u.Bio,
                u.IsVerified
            })
            .ToListAsync();

        return Ok(talents);
    }

    // TALENT: Update the logged-in user's profile.
    [Authorize(Roles = "Talent")]
    [HttpPut("me")]
    public async Task<IActionResult> UpdateMe(
        [FromBody] UpdateTalentDto dto)
    {
        var userIdClaim =
            User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? User.FindFirstValue("nameidentifier")
            ?? User.FindFirstValue("sub")
            ?? User.FindFirstValue(
                "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier");

        if (!int.TryParse(userIdClaim, out var userId))
            return Unauthorized("Invalid authentication token.");

        var user = await _context.Users
            .FirstOrDefaultAsync(u => u.Id == userId);

        if (user == null)
            return NotFound("Talent account not found.");

        if (user.Role != "Talent")
            return Forbid();

        if (dto.Sport != null)
            user.Sport = dto.Sport;

        if (dto.Position != null)
            user.Position = dto.Position;

        if (dto.Province != null)
            user.Province = dto.Province;

        await _context.SaveChangesAsync();

        // The logged-in Talent may see their own email.
        return Ok(new
        {
            user.Id,
            user.FullName,
            user.Email,
            user.Sport,
            user.Position,
            user.Province,
            user.IsVerified
        });
    }
}

public class UpdateTalentDto
{
    public string? Sport { get; set; }
    public string? Position { get; set; }
    public string? Province { get; set; }
}