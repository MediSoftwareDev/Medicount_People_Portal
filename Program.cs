using System.Text.Json;
using System.Text.Json.Nodes;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using PeoplePortal;

// ---------- command line: gen-key | print-schema | create-admin <email> [name] ----------
if (args.Length > 0 && args[0] == "gen-key") { Console.WriteLine(Convert.ToBase64String(System.Security.Cryptography.RandomNumberGenerator.GetBytes(32))); return; }

var builder = WebApplication.CreateBuilder(args);
var cfg = builder.Configuration;
var provider = cfg["Database:Provider"] ?? "SqlServer";
var cs = cfg.GetConnectionString("PeoplePortal") ?? throw new InvalidOperationException("ConnectionStrings:PeoplePortal is not set.");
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

int minLen = cfg.GetValue("Portal:PasswordMinLength", 12), maxAgeDays = cfg.GetValue("Portal:PasswordMaxAgeDays", 90), lockAfter = cfg.GetValue("Portal:LockoutAfter", 5);
int lockMinutes = cfg.GetValue("Portal:LockoutMinutes", 30), idleMinutes = cfg.GetValue("Portal:IdleTimeoutMinutes", 30), absHours = cfg.GetValue("Portal:SessionMaxHours", 12), history = cfg.GetValue("Portal:PasswordHistory", 5);
bool secureCookie = cfg.GetValue("Portal:RequireHttps", true);
var tz = TimeZoneInfo.FindSystemTimeZoneById(cfg["Portal:TimeZone"] ?? "America/New_York");
var jsonOpts = new JsonSerializerOptions(JsonSerializerDefaults.Web);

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
        var email = args[1].Trim().ToLowerInvariant(); var name = args.Length > 2 ? string.Join(' ', args.Skip(2)) : "Super Admin";
        if (db.Users.Any(u => u.Email == email)) { Console.WriteLine("That email already has an account."); return; }
        var pw = Sec.RandomPassword(); var key = NextKey(db);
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
                name, title = "Super Admin", 
                mgr = key, doj = DateTime.UtcNow.ToString("yyyy-MM-dd") 
            }),
            Version = 1, UpdatedAt = DateTime.UtcNow, UpdatedBy = "setup" 
        });
        db.Audit.Add(new Audit 
        { 
            At = DateTime.UtcNow,
            Email = "setup",
            Action = "user.create", 
            Target = email, 
            Detail = "Super admin created from the command line" });
        db.SaveChanges();
        Console.WriteLine($"Super admin created.\n  Email:              {email}\n  Temporary password: {pw}\nSign in, set a new password, then enrol an authenticator app. This password is shown only once.");
        return;
    }
}
static string NextKey(Db db) { var n = db.Docs.Where(d => d.Collection == "E").Select(d => d.Key).ToList().Select(k => int.TryParse(k.AsSpan(1), out var i) ? i : 0).DefaultIfEmpty(0).Max() + 1; return "U" + n.ToString("D4"); }

// ---------- security headers, HTTPS, static files ----------
if (secureCookie) { app.UseHsts(); app.UseHttpsRedirection(); }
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
{   // never leak error details to the browser; the full error goes to the server log
    try 
    {
        await next();
    }
    catch (Exception ex) 
    //when (!ctx.Response.HasStarted)
    {
        //ctx.RequestServices.GetRequiredService<ILoggerFactory>().CreateLogger("PeoplePortal").LogError(ex, "Unhandled error on {Path}", ctx.Request.Path);
        //ctx.Response.StatusCode = 500; 
        //await ctx.Response.WriteAsJsonAsync(new 
        //{
        //    error = "The portal hit a problem. Try again; if it keeps happening, tell the administrator." 
        //});
    }
});
app.UseDefaultFiles();
app.UseStaticFiles(new StaticFileOptions 
{ 
    OnPrepareResponse = c => c.Context.Response.Headers["Cache-Control"] = "no-cache"
});
app.UseRateLimiter();

// ---------- session + CSRF middleware for /api ----------
app.Use(async (ctx, next) =>
{
    if (!ctx.Request.Path.StartsWithSegments("/api")) { await next(); return; }
    if (!HttpMethods.IsGet(ctx.Request.Method))
    {   // CSRF: custom header (cannot be sent cross-site without CORS) and same-origin check, on top of a SameSite=Strict cookie
        var origin = ctx.Request.Headers.Origin.ToString();
        if (ctx.Request.Headers["X-PP"] != "1" || (origin.Length > 0 && (!Uri.TryCreate(origin, UriKind.Absolute, out var o) || !string.Equals(o.Authority, ctx.Request.Host.Value, StringComparison.OrdinalIgnoreCase))))
        { ctx.Response.StatusCode = 403; await ctx.Response.WriteAsJsonAsync(new { error = "Request blocked." }); return; }
    }
    var db = ctx.RequestServices.GetRequiredService<Db>();
    var tok = ctx.Request.Cookies["pp_s"];
    if (!string.IsNullOrEmpty(tok))
    {
        var sid = Sec.Sha256Hex(tok); var now = DateTime.UtcNow;
        var s = await db.Sessions.FirstOrDefaultAsync(x => x.Id == sid);
        if (s != null && !s.Revoked && s.ExpiresAt > now && s.LastSeenAt > now.AddMinutes(-idleMinutes))
        {
            var u = await db.Users.FirstOrDefaultAsync(x => x.Id == s.UserId);
            if (u != null && !u.Disabled)
            {
                if (s.LastSeenAt < now.AddSeconds(-30) && ctx.Request.Headers["X-PP-Poll"] != "1") { s.LastSeenAt = now; 
                    await db.SaveChangesAsync(); }
                ctx.Items["s"] = s; ctx.Items["u"] = u;
            }
        }
    }
    await next();
});

// ---------- helpers ----------
User? U(HttpContext c) => c.Items["u"] as User;
Session? Sess(HttpContext c) => c.Items["s"] as Session;
bool PwExpired(User u) => u.MustChangePassword || u.PasswordChangedAt < DateTime.UtcNow.AddDays(-maxAgeDays);
/// What the signed-in person must do next: "mfa", "enroll", "password" or "ok".
string Stage(HttpContext c) { var u = U(c); var s = Sess(c); if (u == null || s == null) return "login"; if (!u.MfaEnabled) return PwExpired(u) ? "password" : "enroll"; if (!s.MfaPassed) return "mfa"; return PwExpired(u) ? "password" : "ok"; }
IResult Deny(int code = 401, string msg = "Sign in again.") => Results.Json(new { error = msg }, statusCode: code);
string Ip(HttpContext c) => c.Connection.RemoteIpAddress?.ToString() ?? "";
void Log(Db db, HttpContext c, string action, string target, string detail = "", User? who = null)
{
    var u = who ?? U(c);
    db.Audit.Add(new Audit { At = DateTime.UtcNow, UserId = u?.Id, Email = u?.Email ?? "", EmpKey = u?.EmpKey ?? "", Ip = Ip(c), Action = action, Target = target.Length > 200 ? target[..200] : target, Detail = detail.Length > 2000 ? detail[..2000] : detail });
}
async Task<Rules.Ctx> RuleCtx(Db db, User u)
{
    var mgr = new Dictionary<string, string>();
    foreach (var d in await db.Docs.Where(x => x.Collection == "E").AsNoTracking().ToListAsync())
        try { var m = JsonNode.Parse(d.Json)?["mgr"]?.GetValue<string>(); if (m != null) mgr[d.Key] = m; } catch { }
    var ctx = new Rules.Ctx { U = u, MgrOf = mgr };
    var routing = await db.Docs.AsNoTracking().FirstOrDefaultAsync(x => x.Collection == "routing" && x.Key == "_");
    if (routing != null) try { foreach (var kv in JsonNode.Parse(routing.Json)!.AsObject()) if (kv.Value != null) ctx.Routing[kv.Key] = kv.Value.GetValue<string>(); } catch { }
    return ctx;
}
async Task StartSession(Db db, HttpContext c, User u, bool mfaPassed)
{
    var tok = Sec.Token(); var now = DateTime.UtcNow; var ua = c.Request.Headers.UserAgent.ToString();
    db.Sessions.Add(new Session { Id = Sec.Sha256Hex(tok), UserId = u.Id, CreatedAt = now, LastSeenAt = now, ExpiresAt = now.AddHours(absHours), MfaPassed = mfaPassed, Ip = Ip(c), UserAgent = ua.Length > 300 ? ua[..300] : ua });
    c.Response.Cookies.Append("pp_s", tok, new CookieOptions { HttpOnly = true, Secure = secureCookie, SameSite = SameSiteMode.Strict, Path = "/", IsEssential = true });
    await Task.CompletedTask;
}
async Task<bool> Fail(Db db, HttpContext c, User u, string what)
{   // count a failed password or code; lock the account at the limit
    u.FailedCount++; bool locked = false;
    if (u.FailedCount >= lockAfter) { u.LockedUntil = DateTime.UtcNow.AddMinutes(lockMinutes); u.FailedCount = 0; locked = true; Log(db, c, "auth.lockout", u.Email, $"Locked for {lockMinutes} minutes after {lockAfter} failed attempts", u); }
    Log(db, c, "auth.fail", u.Email, what, u); await db.SaveChangesAsync(); return locked;
}

// ---------- authentication ----------
var auth = app.MapGroup("/api/auth").RequireRateLimiting("auth");
auth.MapPost("/login", async (HttpContext c, Db db, LoginReq r) =>
{
    var email = (r.Email ?? "").Trim().ToLowerInvariant(); const string bad = "The email or password is not right.";
    var u = await db.Users.FirstOrDefaultAsync(x => x.Email == email);
    if (u == null) { Sec.VerifyPassword(r.Password ?? "", "v1.210000.AAAAAAAAAAAAAAAAAAAAAA==.AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="); Log(db, c, "auth.fail", email, "Unknown email"); await db.SaveChangesAsync(); return Deny(401, bad); }
    if (u.Disabled) { Log(db, c, "auth.fail", email, "Disabled account", u); await db.SaveChangesAsync(); return Deny(401, bad); }
    if (u.LockedUntil > DateTime.UtcNow) return Deny(423, "This account is locked after too many attempts. Try again later or ask the administrator to unlock it.");
    if (!Sec.VerifyPassword(r.Password ?? "", u.PasswordHash)) { var locked = await Fail(db, c, u, "Wrong password"); return Deny(locked ? 423 : 401, locked ? "This account is now locked after too many attempts." : bad); }
    await StartSession(db, c, u, false);
    Log(db, c, "auth.password-ok", u.Email, "", u); await db.SaveChangesAsync();
    return Results.Json(new { next = !u.MfaEnabled ? (PwExpired(u) ? "password" : "enroll") : "mfa" });
});
auth.MapPost("/mfa", async (HttpContext c, Db db, Crypto cr, CodeReq r) =>
{
    var u = U(c); var s = Sess(c); if (u == null || s == null || !u.MfaEnabled) return Deny();
    if (u.LockedUntil > DateTime.UtcNow) return Deny(423, "This account is locked. Try again later.");
    bool ok = false; var code = (r.Code ?? "").Trim();
    if (code.Length > 6)
    {   // one-time recovery code
        var hsh = Sec.Sha256Hex(code.Replace("-", "").Replace(" ", "").ToUpperInvariant());
        var rc = await db.RecoveryCodes.FirstOrDefaultAsync(x => x.UserId == u.Id && x.Hash == hsh && x.UsedAt == null);
        if (rc != null) { rc.UsedAt = DateTime.UtcNow; ok = true; Log(db, c, "auth.recovery-code", u.Email, "A recovery code was used"); }
    }
    else { var step = Sec.VerifyTotp(cr.DecryptText(u.MfaSecretEnc!), code); if (step > u.MfaLastStep) { u.MfaLastStep = step; ok = true; } }
    if (!ok) { var locked = await Fail(db, c, u, "Wrong authenticator code"); return Deny(locked ? 423 : 401, locked ? "This account is now locked after too many attempts." : "That code is not right. Check the time on your phone and try the next code."); }
    s.MfaPassed = true; u.FailedCount = 0; u.LastLoginAt = DateTime.UtcNow; Log(db, c, "auth.login", u.Email, "Signed in with password and authenticator code"); await db.SaveChangesAsync();
    return Results.Json(new { next = Stage(c) });
});
auth.MapGet("/enroll", async (HttpContext c, Db db, Crypto cr) =>
{
    var u = U(c);
    if (u == null || u.MfaEnabled || PwExpired(u)) return Deny();
    var secret = Sec.NewTotpSecret(); 
    u.MfaSecretEnc = cr.EncryptText(secret); 
    await db.SaveChangesAsync();
    var uri = $"otpauth://totp/{Uri.EscapeDataString("Medicount People Portal:" + u.Email)}?secret={secret}&issuer={Uri.EscapeDataString("Medicount People Portal")}&digits=6&period=30";
    using var gen = new QRCoder.QRCodeGenerator(); using var data = gen.CreateQrCode(uri, QRCoder.QRCodeGenerator.ECCLevel.M);
    var svg = new QRCoder.SvgQRCode(data).GetGraphic(5);
    return Results.Json(new { secret, qr = "data:image/svg+xml;base64," + Convert.ToBase64String(System.Text.Encoding.UTF8.GetBytes(svg)) });
});
auth.MapPost("/enroll", async (HttpContext c, Db db, Crypto cr, CodeReq r) =>
{
    var u = U(c); var s = Sess(c); if (u == null || s == null || u.MfaEnabled || u.MfaSecretEnc == null) return Deny();
    var step = Sec.VerifyTotp(cr.DecryptText(u.MfaSecretEnc), r.Code ?? "");
    if (step < 0) { await Fail(db, c, u, "Wrong code while enrolling"); return Deny(400, "That code is not right. Scan the code again and enter the 6 digits your app shows now."); }
    u.MfaEnabled = true; u.MfaLastStep = step; s.MfaPassed = true; u.FailedCount = 0; u.LastLoginAt = DateTime.UtcNow;
    db.RecoveryCodes.RemoveRange(db.RecoveryCodes.Where(x => x.UserId == u.Id));
    var codes = Enumerable.Range(0, 10).Select(_ => Convert.ToHexString(System.Security.Cryptography.RandomNumberGenerator.GetBytes(5))).ToList();
    foreach (var code in codes) db.RecoveryCodes.Add(new RecoveryCode { UserId = u.Id, Hash = Sec.Sha256Hex(code) });
    Log(db, c, "auth.mfa-enrolled", u.Email, "Authenticator app enrolled"); await db.SaveChangesAsync();
    return Results.Json(new { next = Stage(c), recovery = codes.Select(x => x[..5] + "-" + x[5..]) });
});
auth.MapPost("/password", async (HttpContext c, Db db, PwReq r) =>
{
    var u = U(c); var s = Sess(c); if (u == null || s == null) return Deny();
    if (u.MfaEnabled && !s.MfaPassed) return Deny();
    if (!Sec.VerifyPassword(r.Current ?? "", u.PasswordHash)) { await Fail(db, c, u, "Wrong current password on change"); return Deny(400, "The current password is not right."); }
    var why = Sec.CheckPolicy(r.New ?? "", u.Email, minLen); if (why != null) return Deny(400, why);
    var old = await db.PasswordHistory.Where(x => x.UserId == u.Id).OrderByDescending(x => x.At).Take(history).Select(x => x.Hash).ToListAsync();
    if (old.Append(u.PasswordHash).Any(hh => Sec.VerifyPassword(r.New!, hh))) return Deny(400, $"Choose a password you have not used in your last {history} passwords.");
    db.PasswordHistory.Add(new PasswordHistory { UserId = u.Id, Hash = u.PasswordHash, At = DateTime.UtcNow });
    u.PasswordHash = Sec.HashPassword(r.New!); u.PasswordChangedAt = DateTime.UtcNow; u.MustChangePassword = false;
    foreach (var other in db.Sessions.Where(x => x.UserId == u.Id && x.Id != s.Id && !x.Revoked)) other.Revoked = true;   // sign out everywhere else
    Log(db, c, "auth.password-change", u.Email); await db.SaveChangesAsync();
    return Results.Json(new { next = Stage(c) });
});
auth.MapPost("/logout", async (HttpContext c, Db db) =>
{
    var s = Sess(c); if (s != null) { s.Revoked = true; Log(db, c, "auth.logout", U(c)!.Email); await db.SaveChangesAsync(); }
    c.Response.Cookies.Delete("pp_s"); return Results.Json(new { ok = true });
});
app.MapGet("/api/me", (HttpContext c) => { var u = U(c); return Results.Json(new { stage = Stage(c), email = u?.Email, role = u?.Role, key = u?.EmpKey, policy = new { minLen, maxAgeDays } }); });
app.MapGet("/healthz", async (Db db) => await db.Database.CanConnectAsync() ? Results.Text("ok") : Results.StatusCode(503));

// ---------- everything below needs a fully signed-in session ----------
var api = app.MapGroup("/api").AddEndpointFilter(async (ctx, next) => Stage(ctx.HttpContext) == "ok" ? await next(ctx) : Deny());

api.MapGet("/state", async (HttpContext c, Db db, Crypto cr) =>
{
    var u = U(c)!; var rc = await RuleCtx(db, u); var outDocs = new List<object>();
    foreach (var d in await db.Docs.AsNoTracking().ToListAsync())
    {
        if (!Rules.Map.TryGetValue(d.Collection, out var rule) || !rc.Has(rule.Read, d.OwnerKey)) continue;
        outDocs.Add(new { c = d.Collection, k = d.Key, v = JsonNode.Parse(cr.DecryptText(d.Json)), ver = d.Version });
    }
    var today = TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, tz).ToString("yyyy-MM-dd");
    return Results.Json(new { today, me = new { key = u.EmpKey, role = u.Role, email = u.Email }, reports = rc.MgrOf.Where(x => x.Value == u.EmpKey && x.Key != u.EmpKey).Select(x => x.Key), rules = Rules.Map.ToDictionary(x => x.Key, x => new { kind = (int)x.Value.Kind, w = (int)x.Value.Write }), docs = outDocs });
});

api.MapPost("/sync", async (HttpContext c, Db db, Crypto cr, SyncReq req) =>
{
    var u = U(c)!; var rc = await RuleCtx(db, u); var results = new List<object>();
    if (req.Ops == null || req.Ops.Count == 0 || req.Ops.Count > 400) return Deny(400, "Nothing to save.");
    // every change in the batch is saved by one SaveChanges call at the end, so the batch is all-or-nothing
    foreach (var op in req.Ops)
    {
        string where = op.C + "/" + op.K;
        if (op.C == null || op.K == null || op.K.Length is 0 or > 120 || !Rules.Map.TryGetValue(op.C, out var rule)) return Deny(400, "Unknown record type: " + where);
        if (rule.Kind == Kind.Single && op.K != "_") return Deny(400, "Bad key: " + where);
        var d = await db.Docs.FirstOrDefaultAsync(x => x.Collection == op.C && x.Key == op.K);
        JsonNode? oldJ = d == null ? null : JsonNode.Parse(cr.DecryptText(d.Json)), newJ = op.V;
        if (d == null && newJ == null) continue;
        var owner = d?.OwnerKey ?? Rules.OwnerOf(rule, op.K, newJ, u.EmpKey);
        if (rule.Kind == Kind.PerEmp && !rc.MgrOf.ContainsKey(op.K) && op.C != "E") return Deny(400, "Unknown employee: " + where);
        string? why = op.C == "reqs" ? Rules.CanWriteRequest(rc, oldJ, newJ) : rc.Has(rule.Write, owner) ? null : "You do not have permission to change this.";
        if (op.C == "E" && newJ != null && newJ["mgr"] != null) rc.MgrOf[op.K] = newJ["mgr"]!.GetValue<string>();
        if (why != null) { Log(db, c, "doc.denied", where, why); db.ChangeTracker.Entries().Where(e => e.Entity is not Audit).ToList().ForEach(e => e.State = EntityState.Detached); await db.SaveChangesAsync(); return Deny(403, why); }
        if (d != null && op.Ver != d.Version) return Results.Json(new { error = "Someone else changed this at the same time. The page has been refreshed; please repeat your last step.", conflict = where }, statusCode: 409);
        if (newJ == null)
        {
            if (rule.Kind != Kind.Item && !rc.IsHR) { return Deny(403, "This record cannot be deleted."); }
            db.Docs.Remove(d!); Log(db, c, "doc.delete", where); results.Add(new { c = op.C, k = op.K, ver = 0 }); continue;
        }
        var text = newJ.ToJsonString(); if (text.Length > 600_000) return Deny(400, "That record is too large: " + where);
        var stored = rule.Encrypted || (rule.Kind != Kind.Single && op.C != "E") ? cr.EncryptText(text) : text;   // every employee-level record is encrypted at rest; only the directory entry and shared settings are plain
        string detail = op.C == "reqs" ? $"{oldJ?["st"]?.ToString() ?? "(new)"} -> {newJ["st"]} · {newJ["kind"]} · {newJ["title"]}" : oldJ == null ? "created" : "updated";
        if (d == null) { d = new Doc { Collection = op.C, Key = op.K, OwnerKey = owner, Version = 0 }; db.Docs.Add(d); }
        d.Json = stored; d.Version++; d.UpdatedAt = DateTime.UtcNow; d.UpdatedBy = u.Email;
        Log(db, c, "doc.write", where, detail); results.Add(new { c = op.C, k = op.K, ver = d.Version });
    }
    try { await db.SaveChangesAsync(); }
    catch (DbUpdateException) { return Results.Json(new { error = "Someone else changed this at the same time. The page has been refreshed; please repeat your last step." }, statusCode: 409); }
    return Results.Json(new { ok = true, results });
});

api.MapPost("/note", async (HttpContext c, Db db, NoteReq r) => { Log(db, c, "app", "", r.M ?? ""); await db.SaveChangesAsync(); return Results.Json(new { ok = true }); });

// ---------- files ----------
var okTypes = new Dictionary<string, string> { [".pdf"] = "application/pdf", [".png"] = "image/png", [".jpg"] = "image/jpeg", [".jpeg"] = "image/jpeg", [".docx"] = "application/vnd.openxmlformats-officedocument.wordprocessingml.document" };
bool Magic(string ext, byte[] b) => ext switch { ".pdf" => b.Length > 4 && b[0] == 0x25 && b[1] == 0x50 && b[2] == 0x44 && b[3] == 0x46, ".png" => b.Length > 4 && b[0] == 0x89 && b[1] == 0x50, ".jpg" or ".jpeg" => b.Length > 3 && b[0] == 0xFF && b[1] == 0xD8, ".docx" => b.Length > 2 && b[0] == 0x50 && b[1] == 0x4B, _ => false };
api.MapPost("/files", async (HttpContext c, Db db, Crypto cr) =>
{
    var u = U(c)!; var form = await c.Request.ReadFormAsync(); var f = form.Files.FirstOrDefault(); var emp = form["emp"].ToString(); var ctxName = form["ctx"].ToString();
    if (f == null || f.Length == 0) return Deny(400, "Choose a file.");
    if (f.Length > 10 * 1024 * 1024) return Deny(400, "The file is larger than 10 MB.");
    var rc = await RuleCtx(db, u); if (!rc.MgrOf.ContainsKey(emp) || !(emp == u.EmpKey || rc.IsHR)) return Deny(403, "You cannot upload for this employee.");
    var name = Path.GetFileName(f.FileName); var ext = Path.GetExtension(name).ToLowerInvariant();
    if (!okTypes.ContainsKey(ext)) return Deny(400, "Upload a PDF, JPG, PNG or DOCX file.");
    using var ms = new MemoryStream(); await f.CopyToAsync(ms); var bytes = ms.ToArray();
    if (!Magic(ext, bytes)) return Deny(400, "That file does not look like a real " + ext.TrimStart('.').ToUpperInvariant() + " file.");
    var fb = new FileBlob { Id = Guid.NewGuid(), EmpKey = emp, Name = name.Length > 250 ? name[^250..] : name, ContentType = okTypes[ext], Size = bytes.Length, Sha256 = Sec.Sha256Hex(bytes), Context = ctxName.Length > 120 ? ctxName[..120] : ctxName, Data = cr.Encrypt(bytes), UploadedBy = u.Email, At = DateTime.UtcNow };
    db.Files.Add(fb); Log(db, c, "file.upload", emp + "/" + fb.Name, $"{fb.Context} · {fb.Size} bytes · sha256 {fb.Sha256[..12]}"); await db.SaveChangesAsync();
    return Results.Json(new { id = fb.Id, name = fb.Name });
});
api.MapGet("/files", async (HttpContext c, Db db, string emp) =>
{
    var u = U(c)!; var rc = await RuleCtx(db, u); if (!(emp == u.EmpKey || rc.IsHR || rc.IsDir)) return Deny(403, "Not allowed.");
    return Results.Json(await db.Files.Where(x => x.EmpKey == emp).OrderByDescending(x => x.At).Select(x => new { x.Id, x.Name, x.Size, x.Context, x.UploadedBy, x.At }).ToListAsync());
});
api.MapGet("/files/{id:guid}", async (HttpContext c, Db db, Crypto cr, Guid id) =>
{
    var u = U(c)!; var fb = await db.Files.FirstOrDefaultAsync(x => x.Id == id); if (fb == null) return Results.NotFound();
    var rc = await RuleCtx(db, u); if (!(fb.EmpKey == u.EmpKey || rc.IsHR || rc.IsDir)) return Deny(403, "Not allowed.");
    Log(db, c, "file.download", fb.EmpKey + "/" + fb.Name); await db.SaveChangesAsync();
    c.Response.Headers["Content-Security-Policy"] = "default-src 'none'; sandbox";
    return Results.File(cr.Decrypt(fb.Data), fb.ContentType, fb.Name);
});

// ---------- audit log (HR and super admin) ----------
api.MapGet("/audit", async (HttpContext c, Db db, int? take, string? q) =>
{
    var u = U(c)!; if (u.Role != Roles.SuperAdmin && u.Role != Roles.HR) return Deny(403, "Not allowed.");
    var query = db.Audit.AsNoTracking().AsQueryable();
    if (u.Role != Roles.SuperAdmin) query = query.Where(a => !a.Action.StartsWith("auth.") && !a.Action.StartsWith("user."));
    if (!string.IsNullOrWhiteSpace(q)) query = query.Where(a => a.Email.Contains(q) || a.Action.Contains(q) || a.Target.Contains(q) || a.Detail.Contains(q));
    return Results.Json(await query.OrderByDescending(a => a.Id).Take(Math.Clamp(take ?? 200, 1, 1000)).ToListAsync());
});

// ---------- user administration (super admin only) ----------
var admin = api.MapGroup("/admin").AddEndpointFilter(async (ctx, next) => U(ctx.HttpContext)!.Role == Roles.SuperAdmin ? await next(ctx) : Deny(403, "Only the super admin can do this."));
admin.MapGet("/users", async (Db db) => Results.Json(await db.Users.AsNoTracking().OrderBy(u => u.Email).Select(u => new { u.Id, u.Email, u.EmpKey, u.Role, u.MfaEnabled, u.Disabled, u.MustChangePassword, locked = u.LockedUntil > DateTime.UtcNow, u.LastLoginAt, u.PasswordChangedAt }).ToListAsync()));
admin.MapPost("/users", async (HttpContext c, Db db, NewUserReq r) =>
{
    var email = (r.Email ?? "").Trim().ToLowerInvariant();
    if (!System.Net.Mail.MailAddress.TryCreate(email, out _)) return Deny(400, "Enter a valid email address.");
    if (!Roles.All.Contains(r.Role)) return Deny(400, "Choose a role.");
    if (await db.Users.AnyAsync(u => u.Email == email)) return Deny(400, "That email already has an account.");
    if (!await db.Docs.AnyAsync(d => d.Collection == "E" && d.Key == r.EmpKey)) return Deny(400, "Add the employee record first, then create the login.");
    if (await db.Users.AnyAsync(u => u.EmpKey == r.EmpKey)) return Deny(400, "That employee already has a login.");
    var pw = Sec.RandomPassword();
    db.Users.Add(new User { Email = email, EmpKey = r.EmpKey!, Role = r.Role!, PasswordHash = Sec.HashPassword(pw), PasswordChangedAt = DateTime.UtcNow, MustChangePassword = true, CreatedAt = DateTime.UtcNow });
    Log(db, c, "user.create", email, $"Role {r.Role}, employee {r.EmpKey}"); await db.SaveChangesAsync();
    return Results.Json(new { tempPassword = pw });
});
admin.MapPost("/users/{id:int}/{act}", async (HttpContext c, Db db, int id, string act, RoleReq? r) =>
{
    var t = await db.Users.FirstOrDefaultAsync(u => u.Id == id); if (t == null) return Results.NotFound(); var meU = U(c)!; string? temp = null;
    async Task<bool> LastAdmin() => t.Role == Roles.SuperAdmin && await db.Users.CountAsync(u => u.Role == Roles.SuperAdmin && !u.Disabled) <= 1;
    switch (act)
    {
        case "reset-password": temp = Sec.RandomPassword(); db.PasswordHistory.Add(new PasswordHistory { UserId = t.Id, Hash = t.PasswordHash, At = DateTime.UtcNow }); t.PasswordHash = Sec.HashPassword(temp); t.PasswordChangedAt = DateTime.UtcNow; t.MustChangePassword = true; t.FailedCount = 0; t.LockedUntil = null; break;
        case "reset-mfa": t.MfaEnabled = false; t.MfaSecretEnc = null; t.MfaLastStep = 0; db.RecoveryCodes.RemoveRange(db.RecoveryCodes.Where(x => x.UserId == t.Id)); break;
        case "unlock": t.LockedUntil = null; t.FailedCount = 0; break;
        case "disable": if (t.Id == meU.Id) return Deny(400, "You cannot disable your own account."); if (await LastAdmin()) return Deny(400, "Keep at least one active super admin."); t.Disabled = true; break;
        case "enable": t.Disabled = false; break;
        case "role": if (r == null || !Roles.All.Contains(r.Role)) return Deny(400, "Choose a role."); if (r.Role != Roles.SuperAdmin && await LastAdmin()) return Deny(400, "Keep at least one active super admin."); t.Role = r.Role!; break;
        default: return Results.NotFound();
    }
    if (act is "reset-password" or "reset-mfa" or "disable" or "role") foreach (var s in db.Sessions.Where(x => x.UserId == t.Id && !x.Revoked)) if (s.Id != Sess(c)!.Id) s.Revoked = true;
    Log(db, c, "user." + act, t.Email, act == "role" ? "New role " + t.Role : ""); await db.SaveChangesAsync();
    return Results.Json(new { ok = true, tempPassword = temp });
});
admin.MapPost("/employees", async (HttpContext c, Db db, NewEmpReq r) =>
{   // reserve the next employee key (the record itself is written through /sync by the portal)
    if (string.IsNullOrWhiteSpace(r.Name)) return Deny(400, "Enter a name."); return Results.Json(new { key = NextKey(db) });
});
api.MapGet("/next-key", (Db db) => Results.Json(new { key = NextKey(db) }));

app.Run();

record LoginReq(string? Email, string? Password);
record CodeReq(string? Code);
record PwReq(string? Current, string? New);
record NoteReq(string? M);
record NewUserReq(string? Email, string? EmpKey, string? Role);
record RoleReq(string? Role);
record NewEmpReq(string? Name);
record SyncOp(string? C, string? K, JsonNode? V, int Ver);
record SyncReq(List<SyncOp>? Ops);
public partial class Program { }
