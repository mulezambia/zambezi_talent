using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace ZambeziTalent.API.Data;

public class PostgresDbContextFactory
    : IDesignTimeDbContextFactory<PostgresAppDbContext>
{
    public PostgresAppDbContext CreateDbContext(string[] args)
    {
        var connectionString =
            Environment.GetEnvironmentVariable(
                "ConnectionStrings__DefaultConnection");

        if (string.IsNullOrWhiteSpace(connectionString))
        {
            throw new InvalidOperationException(
                "PostgreSQL connection string is missing.");
        }

        var optionsBuilder =
            new DbContextOptionsBuilder<PostgresAppDbContext>();

        optionsBuilder.UseNpgsql(
            connectionString,
            options =>
            {
                options.MigrationsAssembly(
                    typeof(PostgresAppDbContext).Assembly.FullName);

                options.MigrationsHistoryTable(
                    "__EFMigrationsHistory_Postgres");
            });

        return new PostgresAppDbContext(optionsBuilder.Options);
    }
}
