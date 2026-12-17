using Microsoft.EntityFrameworkCore;
using ZambeziTalent.API.Models;

namespace ZambeziTalent.API.Data;

public class PostgresAppDbContext : DbContext
{
    public PostgresAppDbContext(
        DbContextOptions<PostgresAppDbContext> options)
        : base(options)
    {
    }

    public DbSet<User> Users => Set<User>();

    public DbSet<ContactRequest> ContactRequests => Set<ContactRequest>();

    public DbSet<Shortlist> Shortlists => Set<Shortlist>();

    public DbSet<TrialInvite> TrialInvites => Set<TrialInvite>();

    public DbSet<Video> Videos => Set<Video>();
}
