using Microsoft.EntityFrameworkCore;
using System.ComponentModel.DataAnnotations;

namespace PeoplePortal;

public static class Roles { public const string Employee = "Employee", HR = "HR", Director = "Director", SuperAdmin = "SuperAdmin"; public static readonly string[] All = { Employee, HR, Director, SuperAdmin }; }

public class User
{
    public int Id { get; set; }
    [MaxLength(200)] public string Email { get; set; } = "";
    [MaxLength(20)] public string EmpKey { get; set; } = "";
    [MaxLength(20)] public string Role { get; set; } = Roles.Employee;
    [MaxLength(400)] public string PasswordHash { get; set; } = "";
    public DateTime PasswordChangedAt { get; set; }
    public bool MustChangePassword { get; set; }
    public int FailedCount { get; set; }
    public DateTime? LockedUntil { get; set; }
    [MaxLength(600)] public string? MfaSecretEnc { get; set; }
    public bool MfaEnabled { get; set; }
    public long MfaLastStep { get; set; }
    public bool Disabled { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? LastLoginAt { get; set; }
}
public class PasswordHistory { public int Id { get; set; } public int UserId { get; set; } [MaxLength(400)] public string Hash { get; set; } = ""; public DateTime At { get; set; } }
public class RecoveryCode { public int Id { get; set; } public int UserId { get; set; } [MaxLength(100)] public string Hash { get; set; } = ""; public DateTime? UsedAt { get; set; } }
public class Session
{
    [Key, MaxLength(64)] public string Id { get; set; } = "";   // SHA-256 of the cookie token; the token itself is never stored
    public int UserId { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime LastSeenAt { get; set; }
    public DateTime ExpiresAt { get; set; }
    public bool MfaPassed { get; set; }
    public bool Revoked { get; set; }
    [MaxLength(64)] public string? Ip { get; set; }
    [MaxLength(300)] public string? UserAgent { get; set; }
}
public class Doc
{
    public int Id { get; set; }
    [MaxLength(40)] public string Collection { get; set; } = "";
    [MaxLength(120)] public string Key { get; set; } = "";
    [MaxLength(20)] public string? OwnerKey { get; set; }
    public string Json { get; set; } = "null";
    public int Version { get; set; }
    public DateTime UpdatedAt { get; set; }
    [MaxLength(200)] public string UpdatedBy { get; set; } = "";
}
public class FileBlob
{
    public Guid Id { get; set; }
    [MaxLength(20)] public string EmpKey { get; set; } = "";
    [MaxLength(260)] public string Name { get; set; } = "";
    [MaxLength(100)] public string ContentType { get; set; } = "";
    public long Size { get; set; }
    [MaxLength(64)] public string Sha256 { get; set; } = "";
    [MaxLength(120)] public string Context { get; set; } = "";
    public byte[] Data { get; set; } = Array.Empty<byte>();   // AES-GCM encrypted
    [MaxLength(200)] public string UploadedBy { get; set; } = "";
    public DateTime At { get; set; }
}
public class Audit
{
    public long Id { get; set; }
    public DateTime At { get; set; }
    public int? UserId { get; set; }
    [MaxLength(200)] public string Email { get; set; } = "";
    [MaxLength(20)] public string EmpKey { get; set; } = "";
    [MaxLength(64)] public string Ip { get; set; } = "";
    [MaxLength(60)] public string Action { get; set; } = "";
    [MaxLength(200)] public string Target { get; set; } = "";
    [MaxLength(2000)] public string Detail { get; set; } = "";
}

public class Db : DbContext
{
    public Db(DbContextOptions<Db> o) : base(o) { }
    public DbSet<User> Users => Set<User>();
    public DbSet<PasswordHistory> PasswordHistory => Set<PasswordHistory>();
    public DbSet<RecoveryCode> RecoveryCodes => Set<RecoveryCode>();
    public DbSet<Session> Sessions => Set<Session>();
    public DbSet<Doc> Docs => Set<Doc>();
    public DbSet<FileBlob> Files => Set<FileBlob>();
    public DbSet<Audit> Audit => Set<Audit>();
    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<User>().HasIndex(x => x.Email).IsUnique();
        b.Entity<User>().HasIndex(x => x.EmpKey).IsUnique();
        b.Entity<Doc>().HasIndex(x => new { x.Collection, x.Key }).IsUnique();
        b.Entity<Doc>().Property(x => x.Version).IsConcurrencyToken();
        b.Entity<Session>().HasIndex(x => x.UserId);
        b.Entity<FileBlob>().HasIndex(x => x.EmpKey);
        b.Entity<Audit>().HasIndex(x => x.At);
        b.Entity<PasswordHistory>().HasIndex(x => x.UserId);
        b.Entity<RecoveryCode>().HasIndex(x => x.UserId);
    }
}
