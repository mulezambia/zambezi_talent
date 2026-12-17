using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using ZambeziTalent.API.Data;
using ZambeziTalent.API.Models;

namespace ZambeziTalent.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Scout")]
public class ShortlistController : ControllerBase
{
    private readonly AppDbContext _context;

    public ShortlistController(AppDbContext context)
    {
        _context = context;
    }

    private async Task<User?> GetCurrentScoutAsync()
    {
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

        if (!int.TryParse(userId, out int id))
            return null;

        var scout = await _context.Users.FindAsync(id);

        if (scout == null || scout.Role != "Scout")
            return null;

        return scout;
    }

    // SCOUT: Retrieve only the logged-in Scout's shortlist.
    [HttpGet("{scoutIdentifier}")]
    public async Task<IActionResult> Get(string scoutIdentifier)
    {
        var scout = await GetCurrentScoutAsync();

        if (scout == null)
            return Unauthorized();

        var list = await _context.Shortlists
            .Where(s => s.ScoutEmail.ToLower() == scout.Email.ToLower())
            .ToListAsync();

        return Ok(list);
    }

    // SCOUT: Add or remove a Talent from their own shortlist.
    [HttpPost]
    public async Task<IActionResult> Toggle(
        [FromBody] ShortlistToggleDto dto)
    {
        var scout = await GetCurrentScoutAsync();

        if (scout == null)
            return Unauthorized();

        if (dto.TalentId <= 0)
            return BadRequest("A valid Talent ID is required.");

        var talent = await _context.Users.FirstOrDefaultAsync(u =>
            u.Id == dto.TalentId &&
            u.Role == "Talent");

        if (talent == null)
            return NotFound("Talent account not found.");

        var existing = await _context.Shortlists.FirstOrDefaultAsync(s =>
            s.ScoutEmail.ToLower() == scout.Email.ToLower() &&
            s.TalentId == talent.Id);

        if (existing != null)
        {
            _context.Shortlists.Remove(existing);

            await _context.SaveChangesAsync();

            return Ok(new { shortlisted = false });
        }

        var item = new Shortlist
        {
            ScoutEmail = scout.Email,
            TalentId = talent.Id,
            TalentName = talent.FullName,
            TalentPosition = talent.Position ?? "",
            TalentProvince = talent.Province ?? ""
        };

        _context.Shortlists.Add(item);

        await _context.SaveChangesAsync();

        return Ok(new { shortlisted = true });
    }
}