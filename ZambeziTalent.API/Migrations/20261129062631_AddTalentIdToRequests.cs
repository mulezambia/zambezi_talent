using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ZambeziTalent.API.Migrations
{
    public partial class AddTalentIdToRequests : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Add nullable TalentId to existing TrialInvites.
            migrationBuilder.AddColumn<int>(
                name: "TalentId",
                table: "TrialInvites",
                type: "INTEGER",
                nullable: true);

            // Add nullable TalentId to existing ContactRequests.
            migrationBuilder.AddColumn<int>(
                name: "TalentId",
                table: "ContactRequests",
                type: "INTEGER",
                nullable: true);

            // Link existing trial invitations to Talent accounts
            // using their previously stored email addresses.
            migrationBuilder.Sql(@"
                UPDATE TrialInvites
                SET TalentId = (
                    SELECT Users.Id
                    FROM Users
                    WHERE lower(Users.Email) = lower(TrialInvites.TalentEmail)
                      AND Users.Role = 'Talent'
                    LIMIT 1
                )
                WHERE TalentId IS NULL
                  AND EXISTS (
                    SELECT 1
                    FROM Users
                    WHERE lower(Users.Email) = lower(TrialInvites.TalentEmail)
                      AND Users.Role = 'Talent'
                  );
            ");

            // Link existing contact requests to Talent accounts.
            migrationBuilder.Sql(@"
                UPDATE ContactRequests
                SET TalentId = (
                    SELECT Users.Id
                    FROM Users
                    WHERE lower(Users.Email) = lower(ContactRequests.TalentEmail)
                      AND Users.Role = 'Talent'
                    LIMIT 1
                )
                WHERE TalentId IS NULL
                  AND EXISTS (
                    SELECT 1
                    FROM Users
                    WHERE lower(Users.Email) = lower(ContactRequests.TalentEmail)
                      AND Users.Role = 'Talent'
                  );
            ");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "TalentId",
                table: "TrialInvites");

            migrationBuilder.DropColumn(
                name: "TalentId",
                table: "ContactRequests");
        }
    }
}