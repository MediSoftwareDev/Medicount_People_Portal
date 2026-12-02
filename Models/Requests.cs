using System.Text.Json.Nodes;

namespace PeoplePortal;

public record LoginReq(string? Email, string? Password);
public record PwReq(string? Current, string? New);
public record NoteReq(string? M);
public record NewUserReq(string? Email, string? EmpKey, string? Role, string? Name);
public record RoleReq(string? Role);
public record NewEmpReq(string? Name);
public record SyncOp(string? C, string? K, JsonNode? V, int Ver);
public record SyncReq(List<SyncOp>? Ops);
