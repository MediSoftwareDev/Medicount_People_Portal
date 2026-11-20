using System.Text.Json.Nodes;

namespace PeoplePortal;

[Flags] public enum Scope { None = 0, Self = 1, Mgr = 2, HR = 4, Dir = 8, All = 16 }
public enum Kind { PerEmp, Item, Single }
public record Rule(Kind Kind, Scope Read, Scope Write, bool Encrypted = false);

/// <summary>Who may read and write each kind of record. The server applies these on every read and every write; the browser is never trusted.</summary>
public static class Rules
{
    const Scope S = Scope.Self, M = Scope.Mgr, H = Scope.HR, D = Scope.Dir, A = Scope.All;
    public static readonly Dictionary<string, Rule> Map = new()
    {
        // one record per employee (key = employee key)
        ["E"] = new(Kind.PerEmp, A, H),
        ["shift"] = new(Kind.PerEmp, S | M | H | D, M | H),
        ["ts"] = new(Kind.PerEmp, S | M | H | D, S | M | H),
        ["bal"] = new(Kind.PerEmp, S | M | H | D, M | H | D),
        ["perf"] = new(Kind.PerEmp, S | M | H | D, S | M | H),
        ["sal"] = new(Kind.PerEmp, S | H | D, H, true),
        ["confirmed"] = new(Kind.PerEmp, S | M | H | D, H),
        ["docs"] = new(Kind.PerEmp, S | M | H | D, S | H),
        ["bgv"] = new(Kind.PerEmp, S | M | H | D, H),
        ["train"] = new(Kind.PerEmp, S | M | H | D, S | H),
        ["ack"] = new(Kind.PerEmp, S | M | H | D, S | H),
        ["punch"] = new(Kind.PerEmp, S | M | H | D, S),
        ["access"] = new(Kind.PerEmp, M | H | D, M | H),
        ["edu"] = new(Kind.PerEmp, S | M | H | D, S | H | D),
        ["pemp"] = new(Kind.PerEmp, S | M | H | D, S | H | D),
        ["pkg"] = new(Kind.PerEmp, S | M | H | D, S | H | D),
        ["sign"] = new(Kind.PerEmp, S | M | H | D, S),
        ["empx"] = new(Kind.PerEmp, S | M | H | D, H),
        ["assets"] = new(Kind.PerEmp, S | M | H | D, M | H),
        ["ovr"] = new(Kind.PerEmp, S | H | D, H | D, true),          // approved profile values: bank, PAN, Aadhaar, addresses
        // one record per item (owner = the employee the item is about)
        ["reqs"] = new(Kind.Item, S | M | H | D, S | M | H | D),     // extra field-level rules in CanWriteRequest
        ["exits"] = new(Kind.Item, S | M | H | D, S | M | H),
        ["claims"] = new(Kind.Item, S | M | H | D, S | M | H | D),
        ["tix"] = new(Kind.Item, S | H, S | H),
        ["griev"] = new(Kind.Item, S | H, S | H),
        // single shared records
        ["cfg"] = new(Kind.Single, A, H), ["runs"] = new(Kind.Single, A, H), ["pol"] = new(Kind.Single, A, H),
        ["routing"] = new(Kind.Single, A, H), ["docReq"] = new(Kind.Single, A, H), ["holidays"] = new(Kind.Single, A, H),
        ["docList"] = new(Kind.Single, A, H), ["courses"] = new(Kind.Single, A, H), ["ann"] = new(Kind.Single, A, H),
        ["kudos"] = new(Kind.Single, A, A), ["survey"] = new(Kind.Single, A, A),
    };

    public class Ctx
    {
        public required User U; public required Dictionary<string, string> MgrOf;   // employee key -> manager key
        public Dictionary<string, string> Routing = new(DefaultRouting);                // request kind -> approval route, e.g. "hr,dir"
        public bool IsSA => U.Role == Roles.SuperAdmin;
        public bool IsHR => U.Role == Roles.HR || IsSA;
        public bool IsDir => U.Role == Roles.Director || IsSA;
        public bool Manages(string? emp) => emp != null && emp != U.EmpKey && MgrOf.TryGetValue(emp, out var m) && m == U.EmpKey;
        public bool Has(Scope allowed, string? owner) =>
            IsSA || allowed.HasFlag(Scope.All) || (allowed.HasFlag(Scope.HR) && IsHR) || (allowed.HasFlag(Scope.Dir) && IsDir)
            || (allowed.HasFlag(Scope.Self) && owner != null && owner == U.EmpKey) || (allowed.HasFlag(Scope.Mgr) && Manages(owner));
    }

    public static readonly Dictionary<string, string> DefaultRouting = new() { ["leave"] = "mgr", ["wfh"] = "mgr", ["lwp"] = "mgr", ["holiday"] = "mgr", ["claim"] = "mgr", ["access"] = "mgr", ["profile"] = "hr", ["letter"] = "hr,dir", ["onboard"] = "hr" };

    public static string? OwnerOf(Rule r, string key, JsonNode? json, string creator) =>
        r.Kind == Kind.PerEmp ? key : r.Kind == Kind.Item ? (json?["emp"]?.GetValue<string>() ?? creator) : null;

    static string Str(JsonNode? n, string f) { try { return n?[f]?.ToJsonString() ?? ""; } catch { return ""; } }
    static readonly string[] DecisionFields = { "st", "at", "route", "why" };

    /// <summary>Approval requests: an employee can raise and correct their own; only the approver for the current stage can decide.</summary>
    public static string? CanWriteRequest(Ctx c, JsonNode? oldJ, JsonNode? newJ)
    {
        if (c.IsSA) return null;
        var emp = (oldJ ?? newJ)?["emp"]?.GetValue<string>();
        bool owner = emp == c.U.EmpKey;
        if (oldJ == null)
        {   // create
            if (newJ?["st"]?.GetValue<string>() != "Pending") return "A new request must start as Pending.";
            try
            {   // the route must be the one configured in Administration, starting at its first step
                var kind = newJ?["kind"]?.GetValue<string>() ?? ""; var route = newJ?["route"]?.AsArray();
                if (c.Routing.TryGetValue(kind, out var want) && (route == null || string.Join(",", route.Select(x => x!.GetValue<string>())) != want || (newJ?["at"]?.GetValue<int>() ?? 0) != 0))
                    return "The approval route does not match the configured routing.";
            }
            catch { return "The request is not in the expected format."; }
            return owner || c.IsHR || c.Manages(emp) ? null : "You can only raise requests for yourself.";
        }
        var st = oldJ["st"]?.GetValue<string>() ?? "";
        if (newJ == null) return owner && st != "Approved" || c.IsHR ? null : "You cannot withdraw this request.";
        if (newJ["emp"]?.GetValue<string>() != emp) return "The employee on a request cannot be changed.";
        bool decision = DecisionFields.Any(f => Str(oldJ, f) != Str(newJ, f));
        if (!decision) return owner || c.IsHR || c.IsDir || c.Manages(emp) ? null : "Not allowed.";
        if (st != "Pending")
            return owner && newJ["st"]?.GetValue<string>() == "Pending" && Str(oldJ, "route") == Str(newJ, "route") ? null : "This request has already been decided.";
        string stage = "hr";
        try { var route = oldJ["route"]?.AsArray(); int at = oldJ["at"]?.GetValue<int>() ?? 0; if (route != null && at < route.Count) stage = route[at]!.GetValue<string>(); } catch { }
        bool approver = stage switch { "mgr" => c.Manages(emp), "hr" => c.IsHR, "dir" => c.IsDir, _ => false };
        if (!approver) return "This request is waiting on a different approver.";
        if (owner) return "You cannot approve your own request.";
        return null;
    }
}
