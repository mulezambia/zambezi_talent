namespace ZambeziTalent.API.Models;

// Information returned to the Talent receiving an invitation.
public class TrialInviteForTalentDto
{
    public int Id { get; set; }
    public string ScoutEmail { get; set; } = "";
    public string ScoutName { get; set; } = "";
    public string TalentName { get; set; } = "";
    public string TrialDate { get; set; } = "";
    public string TrialTime { get; set; } = "";
    public string Location { get; set; } = "";
    public string Message { get; set; } = "";
    public string Status { get; set; } = "";
    public DateTime CreatedAt { get; set; }
    public bool ScoutIsVerified { get; set; }
}

// Information returned to the Scout who created an invitation.
public class TrialInviteForScoutDto
{
    public int Id { get; set; }
    public int? TalentId { get; set; }
    public string TalentEmail { get; set; } = "";
    public string TalentName { get; set; } = "";
    public string TrialDate { get; set; } = "";
    public string TrialTime { get; set; } = "";
    public string Location { get; set; } = "";
    public string Message { get; set; } = "";
    public string Status { get; set; } = "";
    public DateTime CreatedAt { get; set; }
}