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
        ["E"] = new(Kind.PerEmp, S | M | H | D, H),
        ["shift"] = new(Kind.PerEmp, S | M | H | D, M | H),
        ["ts"] = new(Kind.PerEmp, S | M | H | D, S | M | H),
        ["bal"] = new(Kind.PerEmp, S | M | H | D, M | H | D),
        ["perf"] = new(Kind.PerEmp, S | M | H | D, S | M | H),
        ["sal"] = new(Kind.PerEmp, S | H, H, true),
        ["confirmed"] = new(Kind.PerEmp, S | M | H | D, H),
        ["docs"] = new(Kind.PerEmp, S | H, S | H),
        ["bgv"] = new(Kind.PerEmp, S | H, H),
        ["ack"] = new(Kind.PerEmp, S | M | H | D, S | H),
        ["punch"] = new(Kind.PerEmp, S | M | H | D, S),
        ["access"] = new(Kind.PerEmp, M | H | D, M | H),
        ["edu"] = new(Kind.PerEmp, S | H, S | H | D),
        ["pemp"] = new(Kind.PerEmp, S | H, S | H | D),
        ["pkg"] = new(Kind.PerEmp, S | H, S | H | D),
        ["sign"] = new(Kind.PerEmp, S | H, S),
        ["empx"] = new(Kind.PerEmp, S | H, H),
        ["assets"] = new(Kind.PerEmp, S | M | H | D, M | H),
        ["ovr"] = new(Kind.PerEmp, S | H, H, true),          // approved profile values: bank, PAN, Aadhaar, addresses
        // one record per item (owner = the employee the item is about)
        ["reqs"] = new(Kind.Item, S | M | H | D, S | M | H | D),     // extra field-level rules in CanWriteRequest
        ["exits"] = new(Kind.Item, S | M | H | D, S | M | H),
        ["claims"] = new(Kind.Item, S | M | H | D, S | M | H | D),
        ["tix"] = new(Kind.Item, S | H, S | H),
        // single shared records
        ["cfg"] = new(Kind.Single, A, Scope.None),
        ["runs"] = new(Kind.Single, A, H),
        ["pol"] = new(Kind.Single, A, H),
        ["routing"] = new(Kind.Single, A, Scope.None),
        ["docReq"] = new(Kind.Single, A, Scope.None),
        ["holidays"] = new(Kind.Single, A, H),
        ["docList"] = new(Kind.Single, A, Scope.None),
    };

    public class Ctx
    {
        public required User U; public required Dictionary<string, string> MgrOf;   // employee key -> manager key
        public Dictionary<string, string> UserRoles = new();                         // employee key -> login role
        public Dictionary<string, string> Routing = new(DefaultRouting);                // request kind -> approval route, e.g. "hr,dir"
        public bool IsSA => U.Role == Roles.SuperAdmin;
        public bool IsHR => Family == Roles.HR || IsSA;
        public bool IsDir => IsSA;
        public string Family = Roles.Employee;
        public Dictionary<string, bool> Overrides = new();
        public bool IsManager => Family == Roles.Manager;
        public bool IsLead => Family == Roles.TeamLead;
        public bool Manages(string? emp)
        {
            if ((!IsManager && !IsLead && !IsSA) || emp == null || emp == U.EmpKey) return false;
            var seen = new HashSet<string>();
            while (seen.Add(emp) && MgrOf.TryGetValue(emp, out var manager))
            {
                if (manager == U.EmpKey) return true;
                if (IsLead || manager == emp) return false;
                emp = manager;
            }
            return false;
        }
        public bool Permit(string collection, string action, string? owner)
        {
            if (!Rules.Map.ContainsKey(collection)) return false;
            if (IsSA) return true;
            if (Overrides.TryGetValue(collection + "." + action, out var enabled) && !enabled) return false;
            if (!Rules.Map.TryGetValue(collection, out var rule)) return false;
            bool self = owner != null && owner == U.EmpKey;
            if (collection == "runs" && action != "view") return IsHR && Overrides.GetValueOrDefault("runs." + action);
            if (collection == "sal" && (!self || action is not ("view" or "download"))) return IsHR && Overrides.GetValueOrDefault("sal." + action);
            if (collection == "tix" && (action is "edit" or "delete")) return IsHR && !self && action == "edit";
            if (collection == "docs" && (action is "approve" or "reject" or "return")) return IsHR && !self;
            if ((collection == "reqs" || collection == "ts") && (action is "approve" or "reject" or "return")) return !self && (IsDir || IsManager && Manages(owner));
            if (action == "configure" || collection is "cfg" or "routing" or "docReq" or "docList") return action == "view" ? Has(rule.Read, owner) : IsHR && Overrides.GetValueOrDefault(collection + ".configure");
            if (IsLead && !self && action != "view" && action != "export" && collection != "perf") return false;
            return Has(action == "view" || action == "download" || action == "export" ? rule.Read : rule.Write, owner);
        }
        public bool Has(Scope allowed, string? owner) =>
            IsSA || allowed.HasFlag(Scope.All) || (allowed.HasFlag(Scope.HR) && IsHR) || (allowed.HasFlag(Scope.Dir) && IsDir)
            || (allowed.HasFlag(Scope.Self) && owner != null && owner == U.EmpKey) || (allowed.HasFlag(Scope.Mgr) && Manages(owner));
    }

    public static readonly Dictionary<string, string> DefaultRouting = new() { ["leave"] = "mgr", ["wfh"] = "mgr", ["lwp"] = "mgr", ["holiday"] = "mgr", ["claim"] = "mgr", ["access"] = "mgr", ["profile"] = "hr", ["letter"] = "hr,dir", ["onboard"] = "hr" };

    public static string ExpectedRoute(Ctx c, string kind, string employee)
    {
        // Every request follows the request owner's reporting line. HR is not an approval stage.
        return c.UserRoles.GetValueOrDefault(employee) is Roles.Manager or Roles.HR ? "dir" : "mgr";
    }

    public static string? OwnerOf(Rule r, string key, JsonNode? json, string creator) =>
        r.Kind == Kind.PerEmp ? key : r.Kind == Kind.Item ? (json?["emp"]?.GetValue<string>() ?? creator) : null;

    static string Str(JsonNode? n, string f) { try { return n?[f]?.ToJsonString() ?? ""; } catch { return ""; } }
    static readonly string[] DecisionFields = { "st", "at", "route", "why" };

    /// <summary>Approval requests: an employee can raise and correct their own; only the approver for the current stage can decide.</summary>
    public static string? CanWriteRequest(Ctx c, JsonNode? oldJ, JsonNode? newJ)
    {
        try
        {
            var emp = (oldJ ?? newJ)?["emp"]?.GetValue<string>();
            bool owner = emp == c.U.EmpKey;
            if (emp == null || !c.MgrOf.ContainsKey(emp)) return "Unknown employee.";
            if (c.UserRoles.GetValueOrDefault(emp) == Roles.SuperAdmin)
                return "Super Admin changes are applied directly and do not require an approval request.";
            if (newJ == null) return "Requests are retained for audit history.";
            var kind = newJ["kind"]?.GetValue<string>() ?? "";
            var status = newJ["st"]?.GetValue<string>();
            var at = newJ["at"]?.GetValue<int>() ?? 0;
            var route = newJ["route"]?.AsArray();
            if (route == null || route.Count == 0 || at < 0 || at >= route.Count) return "Invalid approval stage.";
            if (oldJ == null)
            {
                if (!c.Permit("reqs", "submit", emp) || !(owner || c.IsHR)) return "You cannot submit for this employee.";
                if (status != "Pending" || at != 0 || string.Join(",", route.Select(x => x!.GetValue<string>())) != ExpectedRoute(c, kind, emp)) return "Invalid request type or routing.";
                return null;
            }
            if (Str(oldJ, "emp") != Str(newJ, "emp") || Str(oldJ, "kind") != Str(newJ, "kind") || Str(oldJ, "route") != Str(newJ, "route")) return "Request identity and route are immutable.";
            var oldStatus = oldJ["st"]?.GetValue<string>();
            var oldAt = oldJ["at"]?.GetValue<int>() ?? 0;
            if (owner)
                return oldStatus == "Referred back" && status == "Pending" && at == oldAt && c.Permit("reqs", "submit", emp) ? null : "Only returned requests can be resubmitted by the requester.";
            if (oldStatus != "Pending" || oldAt < 0 || oldAt >= route.Count) return "This request is not awaiting review.";
            var stage = route[oldAt]!.GetValue<string>();
            bool approver = stage switch { "mgr" => c.IsManager && c.Manages(emp), "hr" => false, "dir" => c.IsDir, _ => false };
            if (!approver && !c.IsSA) return "This request is waiting on a different approver.";
            foreach (var field in newJ.AsObject()) if (!DecisionFields.Contains(field.Key) && field.Key != "synced" && Str(oldJ, field.Key) != Str(newJ, field.Key)) return "Reviewers cannot alter submitted request details.";
            foreach (var field in oldJ.AsObject()) if (!DecisionFields.Contains(field.Key) && field.Key != "synced" && Str(oldJ, field.Key) != Str(newJ, field.Key)) return "Reviewers cannot remove submitted request details.";
            if (status is "Rejected" or "Referred back") return at == oldAt && !string.IsNullOrWhiteSpace(newJ["why"]?.GetValue<string>()) && c.Permit("reqs", status == "Rejected" ? "reject" : "return", emp) ? null : "A review reason is required.";
            if (!c.Permit("reqs", "approve", emp)) return "Approval is not permitted.";
            return (oldAt == route.Count - 1 && status == "Approved" && at == oldAt) || (oldAt < route.Count - 1 && status == "Pending" && at == oldAt + 1) ? null : "Invalid approval transition.";
        }
        catch (Exception ex) when (ex is InvalidOperationException or FormatException or ArgumentException) { return "Invalid request format."; }
    }
}
