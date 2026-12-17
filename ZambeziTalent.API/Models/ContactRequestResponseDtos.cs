namespace ZambeziTalent.API.Models;

// Information returned to the Talent receiving a request.
public class ContactRequestForTalentDto
{
    public int Id { get; set; }
    public string ScoutEmail { get; set; } = "";
    public string ScoutName { get; set; } = "";
    public string ScoutPhone { get; set; } = "";
    public string TalentName { get; set; } = "";
    public string Status { get; set; } = "";
    public string Message { get; set; } = "";
    public DateTime CreatedAt { get; set; }
    public bool ScoutIsVerified { get; set; }
}

// Information returned to the Scout who created a request.
public class ContactRequestForScoutDto
{
    public int Id { get; set; }
    public int? TalentId { get; set; }
    public string? TalentEmail { get; set; }
    public string TalentName { get; set; } = "";
    public string Status { get; set; } = "";
    public string Message { get; set; } = "";
    public DateTime CreatedAt { get; set; }
}