using System.Text.Json;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using PeoplePortal;

// ---------- command line: gen-key | print-schema | create-admin <email> [name] ----------
// --- Just check the process 
if (args.Length > 0 && args[0] == "gen-key") { Console.WriteLine(Convert.ToBase64String(System.Security.Cryptography.RandomNumberGenerator.GetBytes(32))); return; }

var builder = WebApplication.CreateBuilder(args);
var cfg = builder.Configuration;
builder.Services.AddControllersWithViews();
builder.Services.AddMemoryCache();
builder.Services.AddHttpClient("Graph", c => c.Timeout=TimeSpan.FromSeconds(20)).ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler { AllowAutoRedirect=false });
builder.Services.AddHttpClient("Zoho", c => { c.Timeout=TimeSpan.FromSeconds(20); c.MaxResponseContentBufferSize=12*1024*1024; }).ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler { AllowAutoRedirect=false });
builder.Services.AddSingleton<PortalSettings>();
var provider = cfg["Database:Provider"] ?? "SqlServer";
var cs = cfg.GetConnectionString("PeoplePortal");
if (string.IsNullOrWhiteSpace(cs))
    throw new InvalidOperationException("ConnectionStrings:PeoplePortal is not set.");
builder.Services.AddDbContext<Db>(o =>
{
    if (provider == "Sqlite") o.UseSqlite(cs);
    else o.UseSqlServer(cs, s => s.EnableRetryOnFailure());
});
builder.Services.AddSingleton<Crypto>();
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = 429;
    o.AddPolicy("auth", ctx => RateLimitPartition.GetFixedWindowLimiter(ctx.Connection.RemoteIpAddress?.ToString() ?? "?", _ => new FixedWindowRateLimiterOptions { PermitLimit = cfg.GetValue("Portal:AuthPerMinute", 20), Window = TimeSpan.FromMinutes(1) }));
});
builder.WebHost.ConfigureKestrel(k => { k.Limits.MaxRequestBodySize = 12 * 1024 * 1024; k.AddServerHeader = false; });
var app = builder.Build();
var settings = app.Services.GetRequiredService<PortalSettings>();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<Db>();
    if (args.Length > 0 && args[0] == "print-schema")
    {
        Console.WriteLine(db.Database.GenerateCreateScript());
        return;
    }
    if (cfg.GetValue("Database:AutoCreate", false)) db.Database.EnsureCreated();
    _ = scope.ServiceProvider.GetRequiredService<Crypto>();   // fail fast when the data key is missing
    if (args.Length > 1 && args[0] == "create-admin")
    {
        var email = args[1].Trim().ToLowerInvariant();
        var name = args.Length > 2 ? string.Join(' ', args.Skip(2)) : "Super Admin";
        if (email.Length > 200 || !System.Net.Mail.MailAddress.TryCreate(email, out var address) || address.Address != email)
        {
            Console.Error.WriteLine("Enter a valid email address.");
            Environment.ExitCode = 1;
            return;
        }
        if (db.Users.Any(u => u.Email == email)) { Console.WriteLine("That email already has an account."); return; }
        var pw = Sec.RandomPassword(); var key = PortalControllerBase.NextKey(db);
        db.Users.Add(new User
        {
            Email = email,
            EmpKey = key,
            Role = Roles.SuperAdmin,
            PasswordHash = Sec.HashPassword(pw),
            PasswordChangedAt = DateTime.UtcNow,
            MustChangePassword = true,
            CreatedAt = DateTime.UtcNow
        });
        db.Docs.Add(new Doc
        {
            Collection = "E",
            Key = key,
            OwnerKey = key,
            Json = JsonSerializer.Serialize(new
            {
                id = "MC-" + key[1..],
                name,
                title = "Super Admin",
                mgr = key,
                doj = DateTime.UtcNow.ToString("yyyy-MM-dd")
            }),
            Version = 1,
            UpdatedAt = DateTime.UtcNow,
            UpdatedBy = "setup"
        });
        db.Audit.Add(new Audit
        {
            At = DateTime.UtcNow,
            Email = "setup",
            Action = "user.create",
            Target = email,
            Detail = "Super admin created from the command line"
        });
        db.SaveChanges();
        Console.WriteLine($"Super admin created.\n  Email:              {email}\n  Temporary password: {pw}\nSign in and set a new password. This password is shown only once.");
        return;
    }
}
// ---------- security headers, HTTPS, static files ----------
if (settings.SecureCookie) { app.UseHsts(); app.UseHttpsRedirection(); }
app.Use(async (ctx, next) =>
{
    var h = ctx.Response.Headers;
    h["Content-Security-Policy"] = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'";
    h["X-Content-Type-Options"] = "nosniff"; h["X-Frame-Options"] = "DENY"; h["Referrer-Policy"] = "no-referrer";
    h["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"; h["Cross-Origin-Opener-Policy"] = "same-origin";
    if (ctx.Request.Path.StartsWithSegments("/api")) { h["Cache-Control"] = "no-store"; h["Pragma"] = "no-cache"; }
    await next();
});
app.Use(async (ctx, next) =>
{
    try { await next(); }
    catch (DbUpdateConcurrencyException) when (!ctx.Response.HasStarted)
    {
        ctx.Response.StatusCode = 409;
        await ctx.Response.WriteAsJsonAsync(new { error = "The account or record changed. Reload the page and try again." });
    }
    catch (Exception ex) when (!ctx.Response.HasStarted)
    {
        app.Logger.LogError(ex, "Unhandled portal error at {Path}", ctx.Request.Path);
        ctx.Response.StatusCode = 500;
        await ctx.Response.WriteAsJsonAsync(new { error = "The portal hit a problem. Try again or contact the administrator." });
    }
});
app.UseStaticFiles(new StaticFileOptions
{
    OnPrepareResponse = c => c.Context.Response.Headers["Cache-Control"] = "no-cache"
});
app.UseRouting();
app.UseRateLimiter();

// ---------- session + CSRF middleware for /api ----------
app.Use(async (ctx, next) =>
{
    if (!ctx.Request.Path.StartsWithSegments("/api")) 
    { 
        await next(); 
        return; 
    }
    if (!HttpMethods.IsGet(ctx.Request.Method))
    {   // CSRF: custom header (cannot be sent cross-site without CORS) and same-origin check, on top of a SameSite=Strict cookie
        var origin = ctx.Request.Headers.Origin.ToString();
        if (ctx.Request.Headers["X-PP"] != "1" || (origin.Length > 0 &&
            (!Uri.TryCreate(origin, UriKind.Absolute, out var source) ||
             !Uri.TryCreate($"{ctx.Request.Scheme}://{ctx.Request.Host}", UriKind.Absolute, out var destination) ||
             !string.Equals(source.GetLeftPart(UriPartial.Authority), destination.GetLeftPart(UriPartial.Authority), StringComparison.OrdinalIgnoreCase))))
        { ctx.Response.StatusCode = 403; await ctx.Response.WriteAsJsonAsync(new { error = "Request blocked." }); return; }
    }
    var db = ctx.RequestServices.GetRequiredService<Db>();
    var tok = ctx.Request.Cookies["pp_s"];
    if (!string.IsNullOrEmpty(tok))
    {
        var sid = Sec.Sha256Hex(tok); var now = DateTime.UtcNow;
        var s = await db.Sessions.FirstOrDefaultAsync(x => x.Id == sid);
        if (s != null && s.MfaPassed && !s.Revoked && s.ExpiresAt > now && s.LastSeenAt > now.AddMinutes(-settings.IdleMinutes))
        {
            var u = await db.Users.FirstOrDefaultAsync(x => x.Id == s.UserId);
            if (u != null && Roles.All.Contains(u.Role) && !u.Disabled && !(u.LockedUntil > now) && s.CreatedAt >= u.PasswordChangedAt)
            {
                if (s.LastSeenAt < now.AddSeconds(-30) && ctx.Request.Headers["X-PP-Poll"] != "1")
                {
                    s.LastSeenAt = now;
                    await db.SaveChangesAsync();
                }
                ctx.Items["s"] = s; ctx.Items["u"] = u;
            }
        }
    }
    await next();
});

app.MapControllers();
app.Run();

public partial class Program { }
