using System.Text.Json;
using Microsoft.EntityFrameworkCore;
namespace PeoplePortal;

// Uses the existing Docs table; role names remain compatible with Users.Role (nvarchar(20)).
public record RolePolicy(string Family, Dictionary<string, bool> Actions);
public static class RolePolicies
{
    public static readonly string[] Actions = { "view", "create", "edit", "delete", "submit", "approve", "reject", "return", "download", "export", "configure" };
    // Describe the inherited authorization scope in the permission editor without changing saved overrides.
    public static Dictionary<string, Dictionary<string,string>> DescribeDefaults() => Roles.All.ToDictionary(role=>role,role=>{
        var context=new Rules.Ctx{U=new User{Role=role,EmpKey="self"},Family=role,MgrOf=new Dictionary<string,string>{{"self","self"},{"report","self"},{"outside","elsewhere"}}};
        return Rules.Map.SelectMany(item=>Actions.Select(action=>new { Key=item.Key+"."+action, Value=item.Value.Kind==Kind.Single?(context.Permit(item.Key,action,null)?"Company":"Denied"):context.Permit(item.Key,action,"outside")?"Company":context.Permit(item.Key,action,"report")?(context.Permit(item.Key,action,"self")?"Self + team":"Team"):context.Permit(item.Key,action,"self")?"Self":"Denied"})).ToDictionary(x=>x.Key,x=>x.Value);
    });
    public static async Task<Dictionary<string, RolePolicy>> Load(Db db)
    {
        var roles = Roles.All.ToDictionary(r => r, r => new RolePolicy(r, new()));
        var doc = await db.Docs.AsNoTracking().FirstOrDefaultAsync(d => d.Collection == "rolePolicies" && d.Key == "_");
        if (doc != null)
            foreach (var (name, policy) in JsonSerializer.Deserialize<Dictionary<string, RolePolicy>>(doc.Json, new JsonSerializerOptions(JsonSerializerDefaults.Web)) ?? new())
                if (name != Roles.SuperAdmin && Roles.All.Contains(name) && policy.Family == name && policy.Actions != null) roles[name] = policy;
        return roles;
    }
}
