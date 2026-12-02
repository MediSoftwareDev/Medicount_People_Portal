using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Text.Json;
using System.Text.RegularExpressions;
namespace PeoplePortal;

[ApiController, Route("api/admin/permissions")]
public sealed class PermissionsController(PortalSettings settings) : PortalControllerBase(settings)
{
    [FullySignedIn, ManageUsers(superAdminOnly: true), HttpGet]
    public async Task<IResult> Get([FromServices] Db db) =>
        Results.Json(new 
        { 
            roles = await RolePolicies.Load(db), 
            collections = Rules.Map.Keys, 
            actions = RolePolicies.Actions,
            defaults=RolePolicies.DescribeDefaults()
        });

    [FullySignedIn, ManageUsers(superAdminOnly: true), HttpPut("{name}")]
    public async Task<IResult> Put([FromServices] Db db, string name, [FromBody] RolePolicy policy)
    {
        if (!Roles.All.Contains(name) || name == Roles.SuperAdmin || policy.Actions == null || policy.Family != name) return Deny(400, "Choose one of the five supported roles. Super Admin cannot be modified.");
        if (Roles.All.Contains(name) && name != policy.Family) return Deny(400, "Built-in role families cannot be changed.");
        if (policy.Actions.Keys.Any(k => !Rules.Map.Keys.Any(c => RolePolicies.Actions.Any(a => k == c + "." + a)))) return Deny(400, "Unknown permission action.");
        var roles = await RolePolicies.Load(db);
        var old = roles.GetValueOrDefault(name);
        roles[name] = policy;
        var d = await db.Docs.FirstOrDefaultAsync(x => x.Collection == "rolePolicies" && x.Key == "_");
        if (d == null) { d = new Doc { Collection = "rolePolicies", Key = "_" }; db.Docs.Add(d); }
        d.Json = JsonSerializer.Serialize(roles.Where(kv => kv.Key != Roles.SuperAdmin).ToDictionary(kv => kv.Key, kv => kv.Value));
        d.Version++; d.UpdatedAt = DateTime.UtcNow; d.UpdatedBy = U(HttpContext)!.Email;
        Log(db, HttpContext, "permission.change", name, JsonSerializer.Serialize(new { old, current = policy }));
        try { await db.SaveChangesAsync(); } catch (DbUpdateException) { return Deny(409, "Permissions changed concurrently. Reload and retry."); }
        return Results.Json(new { ok = true });
    }
}
