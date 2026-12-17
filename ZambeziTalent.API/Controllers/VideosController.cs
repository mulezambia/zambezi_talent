using System.Security.Claims;
using CloudinaryDotNet;
using CloudinaryDotNet.Actions;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ZambeziTalent.API.Data;
using ZambeziTalent.API.Models;

namespace ZambeziTalent.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class VideosController : ControllerBase
{
    private const int MaxClips = 5;
    private const int MaxDurationSeconds = 100;
    private const long MaxFileSize = 100 * 1024 * 1024;

    private readonly AppDbContext _db;
    private readonly Cloudinary _cloudinary;

    public VideosController(
        AppDbContext db,
        Cloudinary cloudinary)
    {
        _db = db;
        _cloudinary = cloudinary;
    }

    private bool TryGetTalentId(out int talentId)
    {
        var claim =
            User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? User.FindFirstValue("nameidentifier")
            ?? User.FindFirstValue("sub");

        return int.TryParse(claim, out talentId);
    }

    // Public: retrieve clips belonging to a talent.
    [AllowAnonymous]
    [HttpGet("talent/{talentId:int}")]
    public async Task<IActionResult> GetTalentVideos(int talentId)
    {
        var videos = await _db.Videos
            .Where(v => v.TalentId == talentId)
            .OrderBy(v => v.CreatedAt)
            .Select(v => new
            {
                v.Id,
                v.SecureUrl,
                v.Format,
                v.DurationSeconds,
                v.CreatedAt
            })
            .ToListAsync();

        return Ok(videos);
    }

    // Talent: upload a video to Cloudinary.
    [Authorize(Roles = "Talent")]
    [HttpPost("upload")]
    [RequestSizeLimit(MaxFileSize)]
    public async Task<IActionResult> Upload(
        IFormFile file,
        CancellationToken cancellationToken)
    {
        if (!TryGetTalentId(out var talentId))
            return Unauthorized("Invalid authentication token.");

        if (file == null || file.Length == 0)
            return BadRequest("Please select a video file.");

        if (!file.ContentType.StartsWith(
                "video/",
                StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest("Only video files are allowed.");
        }

        if (file.Length > MaxFileSize)
            return BadRequest("Maximum video file size is 100 MB.");

        var talent = await _db.Users
            .FirstOrDefaultAsync(
                u => u.Id == talentId &&
                     u.Role == "Talent",
                cancellationToken);

        if (talent == null)
            return NotFound("Talent account not found.");

        var existingCount = await _db.Videos
            .CountAsync(
                v => v.TalentId == talentId,
                cancellationToken);

        if (existingCount >= MaxClips)
            return BadRequest("You can upload a maximum of 5 clips.");

        var publicId =
            $"zambezi_talent/{talentId}/{Guid.NewGuid():N}";

        await using var stream = file.OpenReadStream();

        var uploadParams = new VideoUploadParams
        {
            File = new FileDescription(file.FileName, stream),
            PublicId = publicId
        };

        VideoUploadResult result;

        try
        {
            result = await _cloudinary.UploadAsync(
                uploadParams,
                cancellationToken);
        }
        catch (Exception)
        {
            return StatusCode(
                StatusCodes.Status502BadGateway,
                "Video upload to Cloudinary failed.");
        }

        if (result.Error != null)
        {
            return StatusCode(
                StatusCodes.Status502BadGateway,
                "Cloudinary rejected the video upload.");
        }

        if (result.Duration > MaxDurationSeconds)
        {
            await _cloudinary.DestroyAsync(
                new DeletionParams(result.PublicId)
                {
                    ResourceType = ResourceType.Video
                });

            return BadRequest(
                "Videos must not exceed 100 seconds.");
        }

        var video = new ZambeziTalent.API.Models.Video
        {
            TalentId = talentId,
            PublicId = result.PublicId,
            SecureUrl = result.SecureUrl.ToString(),
            Format = result.Format,
            Bytes = result.Bytes,
            DurationSeconds = result.Duration,
            CreatedAt = DateTime.UtcNow
        };

        try
        {
            _db.Videos.Add(video);
            await _db.SaveChangesAsync(cancellationToken);
        }
        catch
        {
            await _cloudinary.DestroyAsync(
                new DeletionParams(result.PublicId)
                {
                    ResourceType = ResourceType.Video
                });

            return StatusCode(
                StatusCodes.Status500InternalServerError,
                "Video metadata could not be saved.");
        }

        return Ok(new
        {
            video.Id,
            video.SecureUrl,
            video.DurationSeconds,
            video.CreatedAt
        });
    }

    // Talent: delete only their own video.
    [Authorize(Roles = "Talent")]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(
        int id,
        CancellationToken cancellationToken)
    {
        if (!TryGetTalentId(out var talentId))
            return Unauthorized("Invalid authentication token.");

        var video = await _db.Videos
            .FirstOrDefaultAsync(
                v => v.Id == id && v.TalentId == talentId,
                cancellationToken);

        if (video == null)
            return NotFound("Video not found.");

        var deletion = await _cloudinary.DestroyAsync(
            new DeletionParams(video.PublicId)
            {
                ResourceType = ResourceType.Video
            });

        if (deletion.Result != "ok" &&
            deletion.Result != "not found")
        {
            return StatusCode(
                StatusCodes.Status502BadGateway,
                "Cloudinary could not delete the video.");
        }

        _db.Videos.Remove(video);
        await _db.SaveChangesAsync(cancellationToken);

        return Ok(new { message = "Video deleted successfully." });
    }
}
