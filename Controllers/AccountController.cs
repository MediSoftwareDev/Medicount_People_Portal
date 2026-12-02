using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace PeoplePortal;

[ApiController]
[Route("api/auth")]
public sealed class AccountController(PortalSettings settings) : PortalControllerBase(settings)
{
    [Microsoft.AspNetCore.RateLimiting.EnableRateLimiting("auth")]
    [HttpPost("login")]
    public async Task<IResult> Login([FromServices] Db db, [FromBody] LoginReq r)
    {
        var c = HttpContext;
        var email = (r.Email ?? "").Trim().ToLowerInvariant(); const string bad = "The email or password is not right.";
        var u = await db.Users.FirstOrDefaultAsync(x => x.Email == email);
        if (u == null) { Sec.VerifyPassword(r.Password ?? "", "v1.210000.AAAAAAAAAAAAAAAAAAAAAA==.AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="); Log(db, c, "auth.fail", email, "Unknown email"); await db.SaveChangesAsync(); return Deny(401, bad); }
        if (u.Disabled || !Roles.All.Contains(u.Role)) { Log(db, c, "auth.fail", email, "Disabled account", u); await db.SaveChangesAsync(); return Deny(401, bad); }
        if (u.LockedUntil > DateTime.UtcNow) return Deny(423, "This account is locked after too many attempts. Try again later or ask the administrator to unlock it.");
        if (!Sec.VerifyPassword(r.Password ?? "", u.PasswordHash)) { var locked = await Fail(db, c, u, "Wrong password"); return Deny(locked ? 423 : 401, locked ? "This account is now locked after too many attempts." : bad); }
        // Make session creation conditional on the security state observed during password verification.
        db.Entry(u).Property(x => x.PasswordHash).IsModified = true;
        u.FailedCount = 0;
        u.LockedUntil = null;
        u.LastLoginAt = DateTime.UtcNow;

        Log(db, c, "auth.login", u.Email, "Signed in with password", u);
        await StartSession(db, c, u);
        return Results.Json(new { next = PwExpired(u) ? "password" : "ok" });
    }

    [Microsoft.AspNetCore.RateLimiting.EnableRateLimiting("auth")]
    [HttpPost("password")]
    public async Task<IResult> Password([FromServices] Db db, [FromBody] PwReq r)
    {
        var c = HttpContext;
        var u = U(c); var s = Sess(c); if (u == null || s == null) return Deny();
        if (!Sec.VerifyPassword(r.Current ?? "", u.PasswordHash)) { await Fail(db, c, u, "Wrong current password on change"); return Deny(400, "The current password is not right."); }
        var why = Sec.CheckPolicy(r.New ?? "", u.Email, Settings.MinLength); if (why != null) return Deny(400, why);
        var old = await db.PasswordHistory.Where(x => x.UserId == u.Id).OrderByDescending(x => x.At).Take(Settings.PasswordHistory).Select(x => x.Hash).ToListAsync();
        if (old.Append(u.PasswordHash).Any(hh => Sec.VerifyPassword(r.New!, hh))) return Deny(400, $"Choose a password you have not used in your last {Settings.PasswordHistory} passwords.");
        db.PasswordHistory.Add(new PasswordHistory { UserId = u.Id, Hash = u.PasswordHash, At = DateTime.UtcNow });
        u.PasswordHash = Sec.HashPassword(r.New!); u.PasswordChangedAt = DateTime.UtcNow; u.MustChangePassword = false;
        s.CreatedAt = u.PasswordChangedAt;
        foreach (var other in db.Sessions.Where(x => x.UserId == u.Id && x.Id != s.Id && !x.Revoked)) other.Revoked = true;   // sign out everywhere else
        Log(db, c, "auth.password-change", u.Email); await db.SaveChangesAsync();
        return Results.Json(new { next = Stage(c) });
    }

    [Microsoft.AspNetCore.RateLimiting.EnableRateLimiting("auth")]
    [HttpPost("logout")]
    public async Task<IResult> Logout([FromServices] Db db)
    {
        var c = HttpContext;
        var s = Sess(c); if (s != null) { s.Revoked = true; Log(db, c, "auth.logout", U(c)!.Email); await db.SaveChangesAsync(); }
        c.Response.Cookies.Delete("pp_s", SessionCookie(c)); return Results.Json(new { ok = true });
    }
}
