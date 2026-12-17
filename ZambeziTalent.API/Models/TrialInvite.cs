namespace ZambeziTalent.API.Models;

public class TrialInvite
{
    public int Id { get; set; }

    public string ScoutEmail { get; set; } = "";

    public string ScoutName { get; set; } = "";

    // Nullable to preserve existing records.
    public int? TalentId { get; set; }

    public string TalentEmail { get; set; } = "";

    public string TalentName { get; set; } = "";

    public string TrialDate { get; set; } = "";

    public string TrialTime { get; set; } = "";

    public string Location { get; set; } = "";

    public string Message { get; set; } = "";

    public string Status { get; set; } = "Pending";

    public DateTime CreatedAt { get; set; }
}