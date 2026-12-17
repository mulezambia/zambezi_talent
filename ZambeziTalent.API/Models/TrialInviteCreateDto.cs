namespace ZambeziTalent.API.Models;

public class TrialInviteCreateDto
{
    public int TalentId { get; set; }

    public string TrialDate { get; set; } = "";

    public string TrialTime { get; set; } = "";

    public string Location { get; set; } = "";

    public string Message { get; set; } = "";
}