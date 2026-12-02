using Microsoft.EntityFrameworkCore;
using System.Text.Json.Nodes;
namespace PeoplePortal;

public static class OnboardingGuard
{
    public static readonly string[] Defaults = { "Aadhaar card", "PAN card", "Passport-size photograph", "Education certificates", "Previous employer relieving letter", "Bank passbook / cancelled cheque", "Signed appointment letter", "Background verification consent", "Address proof", "Tax and payroll declaration form" };
    private static async Task<JsonNode?> Current(Db db, Crypto crypto, string collection, string key)
    {
        var d = db.Docs.Local.FirstOrDefault(x => x.Collection == collection && x.Key == key) ?? await db.Docs.FirstOrDefaultAsync(x => x.Collection == collection && x.Key == key);
        return d == null || db.Entry(d).State == EntityState.Deleted ? null : JsonNode.Parse(crypto.DecryptText(d.Json));
    }
    public static async Task<string?> Check(Db db, Crypto crypto, string emp, bool final, DateOnly today)
    {
        try
        {
            var profile = await Current(db, crypto, "E", emp);
            var edu = await Current(db, crypto, "edu", emp) as JsonArray;
            var history = await Current(db, crypto, "pemp", emp) as JsonArray;
            var package = await Current(db, crypto, "pkg", emp);
            var docs = await Current(db, crypto, "docs", emp) as JsonArray;
            var rules = await Current(db, crypto, "docReq", "_") as JsonObject;
            var signatures = await Current(db, crypto, "sign", emp) as JsonArray;
            var policies = await Current(db, crypto, "pol", "_") as JsonArray;
            var ack = await Current(db, crypto, "ack", emp) as JsonObject;
            var attributes = await Current(db, crypto, "empx", emp);
            if (profile == null || EmployeeValidation.Validate(profile) != null || edu is not { Count: > 0 } || (!(history is { Count: > 0 }) && package?["fresher"]?.GetValue<bool>() != true)) return "Complete education and employment history first.";
            if (signatures == null || signatures.Count != 3 || signatures.Any(x => x == null || string.IsNullOrWhiteSpace(x["name"]?.GetValue<string>()))) return "All three required signatures must be present.";
            if (policies != null && policies.Any(x => ack?[x?["id"]?.GetValue<string>() ?? ""]?.GetValue<bool>() != true)) return "Acknowledge every required policy.";
            var required = rules == null ? Defaults.Where(n => n != "Previous employer relieving letter" || history is { Count: > 0 }).ToArray() : rules.Where(kv => kv.Value?["req"]?.GetValue<bool>() == true && Applies(kv.Value?["ap"]?.GetValue<string>(), profile, attributes, history)).Select(kv => kv.Key).ToArray();
            foreach (var name in required)
            {
                var doc = docs?.FirstOrDefault(x => x?["n"]?.GetValue<string>() == name);
                if (doc == null || doc["st"]?.GetValue<string>() is not ("Uploaded" or "Verified") || final && doc["st"]?.GetValue<string>() != "Verified" || DateOnly.TryParse(doc["exp"]?.GetValue<string>(), out var expiry) && expiry < today) return "Missing, expired or unverified required document: " + name;
                if (!Guid.TryParse(doc["fileId"]?.GetValue<string>(), out var id) || !await db.Files.AnyAsync(f => f.Id == id && f.EmpKey == emp && f.Context == "document:" + name && f.DeletedAt == null)) return "Required supporting file is missing: " + name;
            }
            return null;
        }
        catch (Exception ex) when (ex is InvalidOperationException or FormatException or ArgumentException) { return "Onboarding data is invalid."; }
    }
    private static bool Applies(string? scope, JsonNode profile, JsonNode? attributes, JsonArray? history) => scope switch
    {
        "All employees" => true, "Experienced hires only" => history is { Count: > 0 },
        _ => scope == "title:" + profile["title"]?.GetValue<string>() || scope == "type:" + attributes?["type"]?.GetValue<string>() || scope == "loc:" + attributes?["loc"]?.GetValue<string>() || scope == "category:" + profile["employeeType"]?.GetValue<string>()
    };
}
