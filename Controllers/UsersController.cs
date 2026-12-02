using System.Net.Mail;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace PeoplePortal;

[ApiController]
[Route("api/admin")]
public sealed class UsersController(PortalSettings settings) : PortalControllerBase(settings)
{
    [FullySignedIn, ManageUsers]
    [HttpGet("users")]
    public async Task<IResult> Users([FromServices] Db db)
    {
        var superAdmin = U(HttpContext)!.Role == Roles.SuperAdmin;
        var users = await db.Users.AsNoTracking()
            .Where(u => superAdmin || u.Role == Roles.Employee)
            .OrderBy(u => u.Email)
            .Select(u => new
            {
                u.Id,
                u.Email,
                u.EmpKey,
                u.Role,
                u.PermissionSet,
                u.Disabled,
                u.MustChangePassword,
                locked = u.LockedUntil > DateTime.UtcNow,
                u.LastLoginAt
            }).ToListAsync();
        // Offer only directory records that have no login, even when the caller cannot list privileged accounts.
        var availableEmployees = await db.Docs.AsNoTracking()
            .Where(d => d.Collection == "E" && !db.Users.Any(u => u.EmpKey == d.Key))
            .Select(d => d.Key).ToListAsync();
        return Results.Json(new { users, availableEmployees });
    }

    [FullySignedIn, ManageUsers]
    [HttpPost("users")]
    public async Task<IResult> CreateUser([FromServices] Db db, [FromBody] NewUserReq request)
    {
        var email = (request.Email ?? "").Trim().ToLowerInvariant();
        if (email.Length > 200 || !MailAddress.TryCreate(email, out var address) || address.Address != email)
            return Deny(400, "Enter a valid email address.");
        if (!((await RolePolicies.Load(db)).ContainsKey(request.Role ?? ""))) return Deny(400, "Choose a role.");
        if (U(HttpContext)!.Role != Roles.SuperAdmin && request.Role != Roles.Employee)
            return Deny(403, "Only a Super Admin can create privileged accounts.");
        if (await db.Users.AnyAsync(u => u.Email == email))
            return Deny(409, "That email already has an account.");

        var empKey = request.EmpKey?.Trim();
        var now = DateTime.UtcNow;
        if (string.IsNullOrEmpty(empKey) || empKey.Length > 20) return Deny(400, "Create the complete employee profile before creating a login.");
        var profile = await db.Docs.FirstOrDefaultAsync(d => d.Collection == "E" && d.Key == empKey);
        if (profile == null) return Deny(400, "Choose an existing employee.");
        var data = System.Text.Json.Nodes.JsonNode.Parse(profile.Json);
        if (data == null || EmployeeValidation.Validate(data) != null) return Deny(400, "Complete the required employee master fields first.");
        if (data["employmentStatus"]?.GetValue<string>() is "Inactive" or "Separated") return Deny(400, "Cannot create a login for an inactive employee.");
        if (request.Role is Roles.Manager or Roles.HR && !await ReportsToSuperAdmin(db, data["mgr"]?.GetValue<string>()))
            return Deny(400, "Managers and HR must report directly to an active Super Admin.");
        if (!string.Equals(data["email"]?.GetValue<string>(), email, StringComparison.OrdinalIgnoreCase)) return Deny(400, "Login email must match the official employee email.");
        if (await db.Users.AnyAsync(u => u.EmpKey == empKey)) return Deny(409, "That employee already has a login.");

        var password = Sec.RandomPassword();
        db.Users.Add(new User
        {
            Email = email,
            EmpKey = empKey,
            Role = request.Role!,
            PasswordHash = Sec.HashPassword(password),
            PasswordChangedAt = now,
            MustChangePassword = true,
            CreatedAt = now
        });
        Log(db, HttpContext, "user.create", email, $"Role {request.Role}, employee {empKey}");
        try { await db.SaveChangesAsync(); }
        catch (DbUpdateException ex) when (
            ex.InnerException is Microsoft.Data.Sqlite.SqliteException { SqliteExtendedErrorCode: 2067 } ||
            ex.InnerException is Microsoft.Data.SqlClient.SqlException { Number: 2601 or 2627 })
        {
            return Deny(409, "The account or employee changed while saving. Refresh and try again.");
        }
        return Results.Json(new { tempPassword = password });
    }

    [FullySignedIn, ManageUsers]
    [HttpPost("users/{id:int}/{act}")]
    public Task<IResult> UpdateUser([FromServices] Db db, int id, string act, [FromBody] RoleReq? request) =>
        db.Database.CreateExecutionStrategy().ExecuteAsync(async () =>
        {
            // Serialize privilege changes with the active-Super-Admin check.
            db.ChangeTracker.Clear();
            await using var transaction = await db.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);
            var result = await ApplyUserUpdate(db, id, act, request);
            await transaction.CommitAsync();
            return result;
        });

    private async Task<IResult> ApplyUserUpdate(Db db, int id, string act, RoleReq? request)
    {
        var current = U(HttpContext)!;
        var actor = await db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == current.Id);
        var sessionId = Sess(HttpContext)!.Id;
        if (actor == null || actor.Disabled || actor.Role != current.Role ||
            !await db.Sessions.AnyAsync(s => s.Id == sessionId && !s.Revoked))
            return Deny();

        var target = await db.Users.FirstOrDefaultAsync(u => u.Id == id);
        if (target == null || (actor.Role != Roles.SuperAdmin && target.Role != Roles.Employee))
            return Results.NotFound();
        if (target.Id == actor.Id)
            return Deny(400, "Use Change password for your own account. Ask another Super Admin for other changes.");

        string? password = null;
        switch (act)
        {
            case "reset-password":
                password = ResetPassword(db, target);
                break;
            case "unlock":
                target.LockedUntil = null;
                target.FailedCount = 0;
                break;
            case "disable":
                if (await IsLastSuperAdmin(db, target)) return Deny(400, "Keep at least one active Super Admin.");
                target.Disabled = true;
                break;
            case "enable":
                if (!Roles.All.Contains(target.Role)) return Deny(400, "Assign a supported role before enabling this account.");
                target.Disabled = false;
                break;
            case "permission-set":
                if (actor.Role != Roles.SuperAdmin || target.Role == Roles.SuperAdmin) return Deny(403, "Only Super Admin may assign permission sets to non-super-admin users.");
                var policies = await RolePolicies.Load(db);
                var selected = request?.Role;
                if (!string.IsNullOrWhiteSpace(selected) && (!policies.TryGetValue(selected, out var set) || set.Family != policies.GetValueOrDefault(target.Role)?.Family)) return Deny(400, "Choose a permission set from the user's role family.");
                target.PermissionSet = string.IsNullOrWhiteSpace(selected) ? null : selected;
                break;
            case "role":
                if (actor.Role != Roles.SuperAdmin) return Deny(403, "Only a Super Admin can change roles.");
                if (request == null || !((await RolePolicies.Load(db)).ContainsKey(request.Role ?? ""))) return Deny(400, "Choose a role.");
                if (request.Role != Roles.SuperAdmin && await IsLastSuperAdmin(db, target))
                    return Deny(400, "Keep at least one active Super Admin.");
                target.Role = request.Role!;
                if (target.Role is Roles.Manager or Roles.HR)
                {
                    var profile = await db.Docs.AsNoTracking().FirstOrDefaultAsync(d => d.Collection == "E" && d.Key == target.EmpKey);
                    var data = profile == null ? null : System.Text.Json.Nodes.JsonNode.Parse(profile.Json);
                    if (!await ReportsToSuperAdmin(db, data?["mgr"]?.GetValue<string>()))
                        return Deny(400, "Managers and HR must report directly to an active Super Admin.");
                }
                target.PermissionSet = null;
                break;
            default:
                return Results.NotFound();
        }

        if (act is "reset-password" or "disable" or "role" or "permission-set")
        {
            foreach (var session in await db.Sessions.Where(x => x.UserId == id && !x.Revoked).ToListAsync())
                session.Revoked = true;
        }

        Log(db, HttpContext, "user." + act, target.Email, act == "role" ? "New role " + target.Role : act == "permission-set" ? "New permission set " + (target.PermissionSet ?? "role default") : "");
        await db.SaveChangesAsync();
        return Results.Json(new { ok = true, tempPassword = password });
    }

    [FullySignedIn, ManageUsers(superAdminOnly: true)]
    [HttpPost("employees")]
    public IResult Employees([FromServices] Db db, [FromBody] NewEmpReq request)
    {
        if (string.IsNullOrWhiteSpace(request.Name)) return Deny(400, "Enter a name.");
        return Results.Json(new { key = NextKey(db) });
    }

    private static async Task<bool> IsLastSuperAdmin(Db db, User target) =>
        target.Role == Roles.SuperAdmin && !target.Disabled &&
        await db.Users.CountAsync(u => u.Role == Roles.SuperAdmin && !u.Disabled) <= 1;

    private static string ResetPassword(Db db, User user)
    {
        var password = Sec.RandomPassword();
        var now = DateTime.UtcNow;
        db.PasswordHistory.Add(new PasswordHistory { UserId = user.Id, Hash = user.PasswordHash, At = now });
        user.PasswordHash = Sec.HashPassword(password);
        user.PasswordChangedAt = now;
        user.MustChangePassword = true;
        user.FailedCount = 0;
        user.LockedUntil = null;
        return password;
    }

    private static async Task<bool> ReportsToSuperAdmin(Db db, string? managerKey) =>
        !string.IsNullOrWhiteSpace(managerKey) &&
        await db.Users.AnyAsync(x => x.EmpKey == managerKey && x.Role == Roles.SuperAdmin && !x.Disabled);
}
