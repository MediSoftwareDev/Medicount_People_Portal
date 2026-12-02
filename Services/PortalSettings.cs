namespace PeoplePortal;

public sealed class PortalSettings(IConfiguration cfg)
{
    public int MinLength { get; } = cfg.GetValue("Portal:PasswordMinLength", 12);
    public int MaxAgeDays { get; } = cfg.GetValue("Portal:PasswordMaxAgeDays", 90);
    public int LockAfter { get; } = cfg.GetValue("Portal:LockoutAfter", 5);
    public int LockMinutes { get; } = cfg.GetValue("Portal:LockoutMinutes", 30);
    public int IdleMinutes { get; } = cfg.GetValue("Portal:IdleTimeoutMinutes", 30);
    public int SessionHours { get; } = cfg.GetValue("Portal:SessionMaxHours", 12);
    public int PasswordHistory { get; } = cfg.GetValue("Portal:PasswordHistory", 5);
    public bool SecureCookie { get; } = cfg.GetValue("Portal:RequireHttps", true);
    public TimeZoneInfo TimeZone { get; } = TimeZoneInfo.FindSystemTimeZoneById(cfg["Portal:TimeZone"] ?? "America/New_York");
}
