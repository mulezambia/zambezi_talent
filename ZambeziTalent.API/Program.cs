using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using Microsoft.OpenApi;
using ZambeziTalent.API.Data;
using CloudinaryDotNet;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using System.Text;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();

// Cloudinary configuration
var cloudName = builder.Configuration["Cloudinary:CloudName"];
var cloudApiKey = builder.Configuration["Cloudinary:ApiKey"];
var cloudApiSecret = builder.Configuration["Cloudinary:ApiSecret"];

if (string.IsNullOrWhiteSpace(cloudName) ||
    string.IsNullOrWhiteSpace(cloudApiKey) ||
    string.IsNullOrWhiteSpace(cloudApiSecret))
{
    throw new InvalidOperationException(
        "Cloudinary configuration is incomplete."
    );
}

var cloudinaryAccount = new Account(
    cloudName,
    cloudApiKey,
    cloudApiSecret
);

builder.Services.AddSingleton(
    new Cloudinary(cloudinaryAccount)
);
builder.Services.AddEndpointsApiExplorer();

builder.Services.AddSwaggerGen(c =>
{
    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Description = "Paste ONLY your JWT token, without the word Bearer",
        Name = "Authorization",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.Http,
        Scheme = "Bearer",
        BearerFormat = "JWT"
    });

    c.AddSecurityRequirement(_ => new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecuritySchemeReference("Bearer"),
            new List<string>() {}
        }
    });
});

// Select database provider. SQLite remains the default.
var databaseProvider =
    builder.Configuration["Database:Provider"] ?? "Sqlite";

var usePostgres = databaseProvider.Equals(
    "Postgres",
    StringComparison.OrdinalIgnoreCase
);

if (usePostgres)
{
    var connectionString =
        builder.Configuration.GetConnectionString("DefaultConnection");

    if (string.IsNullOrWhiteSpace(connectionString))
    {
        throw new InvalidOperationException(
            "PostgreSQL connection string is missing. Configure ConnectionStrings:DefaultConnection."
        );
    }

    void ConfigurePostgres(DbContextOptionsBuilder options)
    {
        options.UseNpgsql(
            connectionString,
            npgsql =>
            {
                npgsql.MigrationsAssembly(
                    typeof(PostgresAppDbContext).Assembly.FullName);

                npgsql.MigrationsHistoryTable(
                    "__EFMigrationsHistory_Postgres");
            });
    }

    // Controllers continue using AppDbContext.
    builder.Services.AddDbContext<AppDbContext>(
        options => ConfigurePostgres(options));

    // This context applies PostgreSQL-specific migrations.
    builder.Services.AddDbContext<PostgresAppDbContext>(
        options => ConfigurePostgres(options));
}
else if (databaseProvider.Equals(
             "Sqlite",
             StringComparison.OrdinalIgnoreCase))
{
    builder.Services.AddDbContext<AppDbContext>(
        options => options.UseSqlite("Data Source=zambezi.db"));
}
else
{
    throw new InvalidOperationException(
        $"Unsupported database provider: {databaseProvider}"
    );
}

// CORS
builder.Services.AddCors(options =>
{
    options.AddPolicy("LocalFrontendOnly", policy =>
    {
        policy.WithOrigins(
                "http://localhost:5173",
                "https://localhost",
                "https://zambezi-talent-web.onrender.com"
            )
            .AllowAnyMethod()
            .AllowAnyHeader();
    });
});

// JWT configuration
var jwtKey = builder.Configuration["Jwt:Key"];

if (string.IsNullOrWhiteSpace(jwtKey) || jwtKey.Length < 64)
{
    throw new InvalidOperationException(
        "JWT signing key is missing or too short. Configure Jwt:Key using User Secrets or an environment variable."
    );
}

var jwtIssuer = builder.Configuration["Jwt:Issuer"];
var jwtAudience = builder.Configuration["Jwt:Audience"];

if (string.IsNullOrWhiteSpace(jwtIssuer) ||
    string.IsNullOrWhiteSpace(jwtAudience))
{
    throw new InvalidOperationException(
        "JWT issuer or audience is missing from configuration."
    );
}

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(opt =>
    {
        opt.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwtIssuer,
            ValidateAudience = true,
            ValidAudience = jwtAudience,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(jwtKey)
            )
        };
    });

builder.Services.AddAuthorization(options =>
{
    options.FallbackPolicy = new AuthorizationPolicyBuilder()
        .RequireAuthenticatedUser()
        .Build();
});

var app = builder.Build();

// Apply migrations using the correct context.
using (var scope = app.Services.CreateScope())
{
    if (usePostgres)
    {
        var db = scope.ServiceProvider
            .GetRequiredService<PostgresAppDbContext>();

        db.Database.Migrate();
    }
    else
    {
        var db = scope.ServiceProvider
            .GetRequiredService<AppDbContext>();

        db.Database.Migrate();
    }
}

// Swagger
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseCors("LocalFrontendOnly");
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.MapGet(
    "/",
    () => "Zambezi Talent API is running - go to /swagger"
).AllowAnonymous();

app.Run();
