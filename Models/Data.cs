using Microsoft.EntityFrameworkCore;
using System.ComponentModel.DataAnnotations;
using System.Reflection.Emit;

namespace PeoplePortal;

public static class Roles { public const string Employee = "Employee", HR = "HR", SuperAdmin = "SuperAdmin", Manager = "Manager", TeamLead = "TeamLead"; public static readonly string[] All = { Employee, HR, Manager, TeamLead, SuperAdmin }; }

public class User
{
    public int Id { get; set; }
    [MaxLength(200)] public string Email { get; set; } = "";
    [MaxLength(20)] public string EmpKey { get; set; } = "";
    [MaxLength(20)] public string Role { get; set; } = Roles.Employee;
    [MaxLength(20)] public string? PermissionSet { get; set; }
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
    public DateTime? DeletedAt { get; set; }
    [MaxLength(200)] public string? DeletedBy { get; set; }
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
        // Compare the original security state on writes without adding columns to existing databases.
        b.Entity<User>().Property(x => x.PasswordHash).IsConcurrencyToken();
        b.Entity<User>().Property(x => x.MfaSecretEnc).IsConcurrencyToken();
        b.Entity<User>().Property(x => x.MfaEnabled).IsConcurrencyToken();
        b.Entity<User>().Property(x => x.MfaLastStep).IsConcurrencyToken();
        b.Entity<User>().Property(x => x.LockedUntil).IsConcurrencyToken();
        b.Entity<User>().Property(x => x.FailedCount).IsConcurrencyToken();
        b.Entity<User>().Property(x => x.Disabled).IsConcurrencyToken();
        b.Entity<User>().Property(x => x.Role).IsConcurrencyToken();
        b.Entity<User>().Property(x => x.PermissionSet).IsConcurrencyToken();
        b.Entity<Session>().Property(x => x.Revoked).IsConcurrencyToken();
        b.Entity<RecoveryCode>().Property(x => x.UsedAt).IsConcurrencyToken();
        b.Entity<User>().HasIndex(x => x.Email).IsUnique();
        b.Entity<User>().HasIndex(x => x.EmpKey).IsUnique();
        b.Entity<Doc>().HasIndex(x => new { x.Collection, x.Key }).IsUnique();
        b.Entity<Doc>().Property(x => x.Version).IsConcurrencyToken();
        b.Entity<Session>().HasIndex(x => x.UserId);
        b.Entity<FileBlob>().HasIndex(x => x.EmpKey);
        b.Entity<FileBlob>().Property(x => x.DeletedAt).IsConcurrencyToken();
        b.Entity<Audit>().HasIndex(x => x.At);
        b.Entity<PasswordHistory>().HasIndex(x => x.UserId);
        b.Entity<RecoveryCode>().HasIndex(x => x.UserId);
    }
}
