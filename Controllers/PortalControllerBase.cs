using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Data;
using System.Text.Json.Nodes;
using static System.Collections.Specialized.BitVector32;

namespace PeoplePortal;

public abstract class PortalControllerBase(PortalSettings settings) : Controller
{
    protected PortalSettings Settings { get; } = settings;
    internal static string NextKey(Db db) { var n = db.Docs.Where(d => d.Collection == "E").Select(d => d.Key).ToList().Select(k => int.TryParse(k.AsSpan(1), out var i) ? i : 0).DefaultIfEmpty(0).Max() + 1; return "U" + n.ToString("D4"); }

    protected User? U(HttpContext c) => c.Items["u"] as User;
    protected Session? Sess(HttpContext c) => c.Items["s"] as Session;
    protected bool PwExpired(User u) => u.MustChangePassword || u.PasswordChangedAt < DateTime.UtcNow.AddDays(-Settings.MaxAgeDays);
    /// What the signed-in person must do next: "login", "password" or "ok".
    protected string Stage(HttpContext context) => GetStage(context, Settings);

    internal static string GetStage(HttpContext context, PortalSettings settings)
    {
        if (context.Items["u"] is not User user || context.Items["s"] is not Session session)
            return "login";

        var passwordExpired = user.MustChangePassword ||
            user.PasswordChangedAt < DateTime.UtcNow.AddDays(-settings.MaxAgeDays);
        // Legacy MFA-pending sessions must not become authenticated on upgrade.
        if (!Roles.All.Contains(user.Role) || !session.MfaPassed) return "login";
        return passwordExpired ? "password" : "ok";
    }
    protected IResult Deny(int code = 401, string msg = "Sign in again.") => Results.Json(new { error = msg }, statusCode: code);
    protected string Ip(HttpContext c) => c.Connection.RemoteIpAddress?.ToString() ?? "";
    protected void Log(Db db, HttpContext c, string action, string target, string detail = "", User? who = null)
    {
        var u = who ?? U(c);
        db.Audit.Add(new Audit { At = DateTime.UtcNow, UserId = u?.Id, Email = u?.Email ?? "", EmpKey = u?.EmpKey ?? "", Ip = Ip(c), Action = action, Target = target.Length > 200 ? target[..200] : target, Detail = detail.Length > 2000 ? detail[..2000] : detail });
    }
    protected async Task<Rules.Ctx> RuleCtx(Db db, User u)
    {
        var mgr = new Dictionary<string, string>();
        foreach (var d in await db.Docs.Where(x => x.Collection == "E").AsNoTracking().ToListAsync())
            try { var m = JsonNode.Parse(d.Json)?["mgr"]?.GetValue<string>(); if (m != null) mgr[d.Key] = m; } catch { }
        var userRoles = await db.Users.AsNoTracking().Where(x => !x.Disabled).ToDictionaryAsync(x => x.EmpKey, x => x.Role);
        var policies = await RolePolicies.Load(db);
        var policy = policies.GetValueOrDefault(u.Role);
        if (u.Role != Roles.SuperAdmin && u.PermissionSet != null && policies.TryGetValue(u.PermissionSet, out var selected) && selected.Family == policy?.Family) policy = selected;
        var ctx = new Rules.Ctx { U = u, MgrOf = mgr, UserRoles = userRoles, Family = policy?.Family ?? Roles.Employee, Overrides = policy?.Actions ?? new() };
        var routing = await db.Docs.AsNoTracking().FirstOrDefaultAsync(x => x.Collection == "routing" && x.Key == "_");
        if (routing != null) try { foreach (var kv in JsonNode.Parse(routing.Json)!.AsObject()) if (kv.Value != null) ctx.Routing[kv.Key] = kv.Value.GetValue<string>(); } catch { }
        return ctx;
    }
    protected async Task StartSession(Db db, HttpContext c, User u)
    {
        // MfaPassed is a legacy database field: true means the current password-only sign-in completed.
        var tok = Sec.Token(); var now = DateTime.UtcNow; var ua = c.Request.Headers.UserAgent.ToString();
        db.Sessions.Add(new Session { Id = Sec.Sha256Hex(tok), UserId = u.Id, CreatedAt = now, LastSeenAt = now, ExpiresAt = now.AddHours(Settings.SessionHours), MfaPassed = true, Ip = Ip(c), UserAgent = ua.Length > 300 ? ua[..300] : ua });
        await db.SaveChangesAsync();
        c.Response.Cookies.Append("pp_s", tok, SessionCookie(c));
    }
    protected async Task<bool> Fail(Db db, HttpContext c, User u, string what)
    {   // count a failed password; lock the account at the limit
        u.FailedCount++; bool locked = false;
        if (u.FailedCount >= Settings.LockAfter) { u.LockedUntil = DateTime.UtcNow.AddMinutes(Settings.LockMinutes); u.FailedCount = 0; locked = true; Log(db, c, "auth.lockout", u.Email, $"Locked for {Settings.LockMinutes} minutes after {Settings.LockAfter} failed attempts", u); }
        Log(db, c, "auth.fail", u.Email, what, u); await db.SaveChangesAsync(); return locked;
    }

    protected CookieOptions SessionCookie(HttpContext context) => new()
    {
        HttpOnly = true,
        Secure = Settings.SecureCookie,
        SameSite = SameSiteMode.Strict,
        Path = context.Request.PathBase.HasValue ? context.Request.PathBase.Value : "/",
        IsEssential = true
    };
}
