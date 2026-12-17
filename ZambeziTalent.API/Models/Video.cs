namespace ZambeziTalent.API.Models;

public class Video
{
    public int Id { get; set; }

    public int TalentId { get; set; }

    public string PublicId { get; set; } = "";

    public string SecureUrl { get; set; } = "";

    public string Format { get; set; } = "";

    public long Bytes { get; set; }

    public double DurationSeconds { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
