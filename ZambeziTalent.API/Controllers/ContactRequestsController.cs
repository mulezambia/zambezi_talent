using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using ZambeziTalent.API.Data;
using ZambeziTalent.API.Models;

namespace ZambeziTalent.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ContactRequestsController : ControllerBase
{
    private readonly AppDbContext _db;

    public ContactRequestsController(AppDbContext db)
    {
        _db = db;
    }

    private async Task<User?> GetCurrentUserAsync()
    {
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

        if (!int.TryParse(userId, out int id))
            return null;

        return await _db.Users.FindAsync(id);
    }

    // SCOUT: Create a contact request using Talent ID.
    [Authorize(Roles = "Scout")]
    [HttpPost]
    public async Task<IActionResult> Create(
        [FromBody] ContactRequestCreateDto dto)
    {
        try
        {
            if (dto.TalentId <= 0)
                return BadRequest("A valid Talent ID is required.");

            if (dto.Message?.Length > 1000)
                return BadRequest("Message cannot exceed 1000 characters.");

            if (dto.ScoutPhone?.Length > 30)
                return BadRequest("Phone number is too long.");

            var scout = await GetCurrentUserAsync();

            if (scout == null || scout.Role != "Scout")
                return Unauthorized("Scout account could not be verified.");

            var talent = await _db.Users.FirstOrDefaultAsync(u =>
                u.Id == dto.TalentId &&
                u.Role == "Talent");

            if (talent == null)
                return NotFound("The selected Talent account was not found.");

            var existing = await _db.ContactRequests.FirstOrDefaultAsync(x =>
                x.ScoutEmail.ToLower() == scout.Email.ToLower() &&
                x.Status == "Pending" &&
                (
                    x.TalentId == talent.Id ||
                    (
                        x.TalentId == null &&
                        x.TalentEmail.ToLower() == talent.Email.ToLower()
                    )
                ));

            if (existing != null)
            {
                return Ok(new ContactRequestForScoutDto
                {
                    Id = existing.Id,
                    TalentId = talent.Id,
                    TalentEmail = existing.Status == "Accepted"
                        ? talent.Email
                        : null,
                    TalentName = existing.TalentName,
                    Status = existing.Status,
                    Message = existing.Message,
                    CreatedAt = existing.CreatedAt
                });
            }

            var request = new ContactRequest
            {
                ScoutEmail = scout.Email,
                ScoutName = scout.FullName,
                ScoutPhone = dto.ScoutPhone?.Trim() ?? "",
                TalentId = talent.Id,
                TalentEmail = talent.Email,
                TalentName = talent.FullName,
                Message = dto.Message?.Trim() ?? "",
                Status = "Pending",
                CreatedAt = DateTime.UtcNow
            };

            _db.ContactRequests.Add(request);

            await _db.SaveChangesAsync();

            return Ok(new ContactRequestForScoutDto
            {
                Id = request.Id,
                TalentId = talent.Id,
                TalentEmail = null,
                TalentName = talent.FullName,
                Status = request.Status,
                Message = request.Message,
                CreatedAt = request.CreatedAt
            });
        }
        catch (Exception ex)
        {
            Console.WriteLine("CREATE CONTACT REQUEST ERROR: " + ex);

            return StatusCode(
                500,
                "An error occurred while creating the contact request.");
        }
    }

    // TALENT: View requests addressed to the logged-in Talent.
    [Authorize(Roles = "Talent")]
    [HttpGet("for-talent")]
    public async Task<IActionResult> ForTalent()
    {
        try
        {
            var talent = await GetCurrentUserAsync();

            if (talent == null || talent.Role != "Talent")
                return Unauthorized();

            var list = await _db.ContactRequests
                .Where(x =>
                    x.TalentId == talent.Id ||
                    (
                        x.TalentId == null &&
                        x.TalentEmail.ToLower() == talent.Email.ToLower()
                    ))
                .OrderByDescending(x => x.CreatedAt)
                .Select(x => new ContactRequestForTalentDto
                {
                    Id = x.Id,
                    ScoutEmail = x.ScoutEmail,
                    ScoutName = x.ScoutName,
                    ScoutPhone = x.ScoutPhone,
                    TalentName = x.TalentName,
                    Status = x.Status,
                    Message = x.Message,
                    CreatedAt = x.CreatedAt,
                    ScoutIsVerified = _db.Users
                        .Where(u => u.Email.ToLower() == x.ScoutEmail.ToLower())
                        .Select(u => (bool?)u.IsVerified)
                        .FirstOrDefault() ?? false
                })
                .ToListAsync();

            return Ok(list);
        }
        catch (Exception ex)
        {
            Console.WriteLine("FOR-TALENT ERROR: " + ex);

            return StatusCode(500, "Could not retrieve contact requests.");
        }
    }

    // SCOUT: View requests created by the logged-in Scout.
    [Authorize(Roles = "Scout")]
    [HttpGet("for-scout")]
    public async Task<IActionResult> ForScout()
    {
        try
        {
            var scout = await GetCurrentUserAsync();

            if (scout == null || scout.Role != "Scout")
                return Unauthorized();

            var list = await _db.ContactRequests
                .Where(x =>
                    x.ScoutEmail.ToLower() == scout.Email.ToLower())
                .OrderByDescending(x => x.CreatedAt)
                .Select(x => new ContactRequestForScoutDto
                {
                    Id = x.Id,
                    TalentId = x.TalentId,
                    TalentEmail = x.Status == "Accepted"
                        ? x.TalentEmail
                        : null,
                    TalentName = x.TalentName,
                    Status = x.Status,
                    Message = x.Message,
                    CreatedAt = x.CreatedAt
                })
                .ToListAsync();

            return Ok(list);
        }
        catch (Exception ex)
        {
            Console.WriteLine("FOR-SCOUT ERROR: " + ex);

            return StatusCode(500, "Could not retrieve contact requests.");
        }
    }

    // TALENT: Only the intended recipient can respond.
    [Authorize(Roles = "Talent")]
    [HttpPost("{id}/respond")]
    public async Task<IActionResult> Respond(
        int id,
        [FromBody] string status)
    {
        var talent = await GetCurrentUserAsync();

        if (talent == null || talent.Role != "Talent")
            return Unauthorized();

        var request = await _db.ContactRequests.FindAsync(id);

        if (request == null)
            return NotFound("Contact request not found.");

        var belongsToTalent =
            request.TalentId == talent.Id ||
            (
                request.TalentId == null &&
                string.Equals(
                    request.TalentEmail,
                    talent.Email,
                    StringComparison.OrdinalIgnoreCase)
            );

        if (!belongsToTalent)
            return Forbid();

        if (request.Status != "Pending")
            return BadRequest("This request has already been responded to.");

        var normalized = (status ?? "").Trim().ToLowerInvariant();

        if (normalized != "accepted" && normalized != "declined")
            return BadRequest("Invalid response. Use Accepted or Declined.");

        request.Status = normalized == "accepted"
            ? "Accepted"
            : "Declined";

        // Keep the existing Talent ID populated for legacy records.
        request.TalentId ??= talent.Id;

        await _db.SaveChangesAsync();

        return Ok(new
        {
            request.Id,
            request.Status,
            request.CreatedAt
        });
    }
}