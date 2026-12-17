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
public class TrialInvitesController : ControllerBase
{
    private readonly AppDbContext _db;

    public TrialInvitesController(AppDbContext db)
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

    // SCOUT: Create a trial invitation using Talent ID.
    [Authorize(Roles = "Scout")]
    [HttpPost]
    public async Task<IActionResult> Create(
        [FromBody] TrialInviteCreateDto dto)
    {
        if (dto.TalentId <= 0)
            return BadRequest("A valid Talent ID is required.");

        if (string.IsNullOrWhiteSpace(dto.TrialDate))
            return BadRequest("Trial date is required.");

        if (string.IsNullOrWhiteSpace(dto.TrialTime))
            return BadRequest("Trial time is required.");

        if (string.IsNullOrWhiteSpace(dto.Location))
            return BadRequest("Trial location is required.");

        if (dto.Message?.Length > 1000)
            return BadRequest("Message cannot exceed 1000 characters.");

        var scout = await GetCurrentUserAsync();

        if (scout == null || scout.Role != "Scout")
            return Unauthorized("Scout account could not be verified.");

        var talent = await _db.Users.FirstOrDefaultAsync(u =>
            u.Id == dto.TalentId &&
            u.Role == "Talent");

        if (talent == null)
            return NotFound("Talent account not found.");

        // A Scout must have an accepted contact request first.
        var contactAccepted = await _db.ContactRequests.AnyAsync(x =>
            x.ScoutEmail.ToLower() == scout.Email.ToLower() &&
            x.Status == "Accepted" &&
            (
                x.TalentId == talent.Id ||
                (
                    x.TalentId == null &&
                    x.TalentEmail.ToLower() == talent.Email.ToLower()
                )
            ));

        if (!contactAccepted)
        {
            return BadRequest(
                "Contact must be Accepted before sending a trial invitation.");
        }

        var trialDate = dto.TrialDate.Trim();

        // Prevent duplicate pending invitations for the same date.
        var existing = await _db.TrialInvites.FirstOrDefaultAsync(x =>
            x.ScoutEmail.ToLower() == scout.Email.ToLower() &&
            x.TrialDate == trialDate &&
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
            return Ok(new TrialInviteForScoutDto
            {
                Id = existing.Id,
                TalentId = talent.Id,
                TalentEmail = existing.TalentEmail,
                TalentName = existing.TalentName,
                TrialDate = existing.TrialDate,
                TrialTime = existing.TrialTime,
                Location = existing.Location,
                Message = existing.Message,
                Status = existing.Status,
                CreatedAt = existing.CreatedAt
            });
        }

        var invite = new TrialInvite
        {
            ScoutEmail = scout.Email,
            ScoutName = scout.FullName,
            TalentId = talent.Id,
            TalentEmail = talent.Email,
            TalentName = talent.FullName,
            TrialDate = trialDate,
            TrialTime = dto.TrialTime.Trim(),
            Location = dto.Location.Trim(),
            Message = dto.Message?.Trim() ?? "",
            Status = "Pending",
            CreatedAt = DateTime.UtcNow
        };

        _db.TrialInvites.Add(invite);

        await _db.SaveChangesAsync();

        return Ok(new TrialInviteForScoutDto
        {
            Id = invite.Id,
            TalentId = talent.Id,
            TalentEmail = talent.Email,
            TalentName = talent.FullName,
            TrialDate = invite.TrialDate,
            TrialTime = invite.TrialTime,
            Location = invite.Location,
            Message = invite.Message,
            Status = invite.Status,
            CreatedAt = invite.CreatedAt
        });
    }

    // TALENT: Retrieve invitations belonging to the logged-in Talent.
    [Authorize(Roles = "Talent")]
    [HttpGet("for-talent")]
    public async Task<IActionResult> ForTalent()
    {
        var talent = await GetCurrentUserAsync();

        if (talent == null || talent.Role != "Talent")
            return Unauthorized();

        var list = await _db.TrialInvites
            .Where(x =>
                x.TalentId == talent.Id ||
                (
                    x.TalentId == null &&
                    x.TalentEmail.ToLower() == talent.Email.ToLower()
                ))
            .OrderByDescending(x => x.CreatedAt)
            .Select(x => new TrialInviteForTalentDto
            {
                Id = x.Id,
                ScoutEmail = x.ScoutEmail,
                ScoutName = x.ScoutName,
                TalentName = x.TalentName,
                TrialDate = x.TrialDate,
                TrialTime = x.TrialTime,
                Location = x.Location,
                Message = x.Message,
                Status = x.Status,
                CreatedAt = x.CreatedAt,
                ScoutIsVerified = _db.Users
                    .Where(u => u.Email.ToLower() == x.ScoutEmail.ToLower())
                    .Select(u => (bool?)u.IsVerified)
                    .FirstOrDefault() ?? false
            })
            .ToListAsync();

        return Ok(list);
    }

    // SCOUT: Retrieve invitations created by the logged-in Scout.
    [Authorize(Roles = "Scout")]
    [HttpGet("for-scout")]
    public async Task<IActionResult> ForScout()
    {
        var scout = await GetCurrentUserAsync();

        if (scout == null || scout.Role != "Scout")
            return Unauthorized();

        var list = await _db.TrialInvites
            .Where(x =>
                x.ScoutEmail.ToLower() == scout.Email.ToLower())
            .OrderByDescending(x => x.CreatedAt)
            .Select(x => new TrialInviteForScoutDto
            {
                Id = x.Id,
                TalentId = x.TalentId,
                TalentEmail = x.TalentEmail,
                TalentName = x.TalentName,
                TrialDate = x.TrialDate,
                TrialTime = x.TrialTime,
                Location = x.Location,
                Message = x.Message,
                Status = x.Status,
                CreatedAt = x.CreatedAt
            })
            .ToListAsync();

        return Ok(list);
    }

    // TALENT: Only the invited Talent can respond.
    [Authorize(Roles = "Talent")]
    [HttpPost("{id}/respond")]
    public async Task<IActionResult> Respond(
        int id,
        [FromBody] string status)
    {
        var talent = await GetCurrentUserAsync();

        if (talent == null || talent.Role != "Talent")
            return Unauthorized();

        var invite = await _db.TrialInvites.FindAsync(id);

        if (invite == null)
            return NotFound("Trial invitation not found.");

        var belongsToTalent =
            invite.TalentId == talent.Id ||
            (
                invite.TalentId == null &&
                string.Equals(
                    invite.TalentEmail,
                    talent.Email,
                    StringComparison.OrdinalIgnoreCase)
            );

        if (!belongsToTalent)
            return Forbid();

        if (invite.Status != "Pending")
        {
            return BadRequest(
                "This invitation has already been responded to.");
        }

        var normalized = (status ?? "").Trim().ToLowerInvariant();

        if (normalized != "accepted" && normalized != "declined")
        {
            return BadRequest(
                "Invalid response. Use Accepted or Declined.");
        }

        invite.Status = normalized == "accepted"
            ? "Accepted"
            : "Declined";

        invite.TalentId ??= talent.Id;

        await _db.SaveChangesAsync();

        return Ok(new
        {
            invite.Id,
            invite.Status,
            invite.CreatedAt
        });
    }
}