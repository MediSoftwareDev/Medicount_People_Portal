using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Data;
using System.Text.Json.Nodes;

namespace PeoplePortal;

[ApiController]
[Route("api")]
public sealed class RecordsController(PortalSettings settings) : PortalControllerBase(settings)
{
    private static readonly Dictionary<string, string> okTypes = new Dictionary<string, string> { [".pdf"] = "application/pdf", [".png"] = "image/png", [".jpg"] = "image/jpeg", [".jpeg"] = "image/jpeg", [".docx"] = "application/vnd.openxmlformats-officedocument.wordprocessingml.document" };
    private static bool Magic(string ext, byte[] b) => ext switch { ".pdf" => b.Length > 4 && b[0] == 0x25 && b[1] == 0x50 && b[2] == 0x44 && b[3] == 0x46, ".png" => b.Length > 4 && b[0] == 0x89 && b[1] == 0x50, ".jpg" or ".jpeg" => b.Length > 3 && b[0] == 0xFF && b[1] == 0xD8, ".docx" => IsDocx(b), _ => false };

    private static bool IsDocx(byte[] bytes)
    {
        try
        {
            using var zip = new System.IO.Compression.ZipArchive(new MemoryStream(bytes), System.IO.Compression.ZipArchiveMode.Read);
            return zip.Entries.Count <= 2000 && zip.Entries.Sum(e => e.Length) <= 100L * 1024 * 1024 && zip.GetEntry("[Content_Types].xml") != null && zip.GetEntry("word/document.xml") != null && !zip.Entries.Any(e => e.FullName.EndsWith("vbaProject.bin", StringComparison.OrdinalIgnoreCase));
        }
        catch (Exception ex) when (ex is InvalidDataException or IOException or OverflowException) { return false; }
    }

    [HttpGet("~/api/me")]
    public IResult Me()
    {
        var c = HttpContext; var u = U(c); return Results.Json(new { stage = Stage(c), email = u?.Email, role = u?.Role, key = u?.EmpKey, policy = new { minLen = Settings.MinLength, maxAgeDays = Settings.MaxAgeDays } });
    }

    [HttpGet("~/healthz")]
    public async Task<IResult> Health([FromServices] Db db)
        => await db.Database.CanConnectAsync() ? Results.Text("ok") : Results.StatusCode(503);

    [FullySignedIn]
    [HttpGet("state")]
    public async Task<IResult> State([FromServices] Db db, [FromServices] Crypto cr)
    {
        var c = HttpContext;
        var u = U(c)!; var rc = await RuleCtx(db, u); var outDocs = new List<object>();
        foreach (var d in await db.Docs.AsNoTracking().ToListAsync())
        {
            if (!Rules.Map.TryGetValue(d.Collection, out var rule) || !rc.Permit(d.Collection, "view", rule.Kind == Kind.PerEmp ? d.Key : d.OwnerKey)) continue;
            var value = JsonNode.Parse(cr.DecryptText(d.Json));
            if (d.Collection == "reqs" && d.OwnerKey != u.EmpKey && !rc.IsSA && !rc.IsHR)
            {
                var kind = value?["kind"]?.GetValue<string>();
                if (!rc.IsDir && kind is not ("leave" or "wfh" or "lwp" or "holiday" or "claim" or "access")) continue;
                if (rc.IsDir && !(value?["route"] is JsonArray route && route.Any(x => x?.GetValue<string>() == "dir"))) continue;
            }
            if (d.Collection == "E" && d.Key != u.EmpKey && !rc.IsHR && !rc.IsSA && value is JsonObject directory)
            { directory.Remove("email"); directory.Remove("phone"); directory.Remove("countryCode"); }
            outDocs.Add(new { c = d.Collection, k = d.Key, v = value, ver = d.Version });
        }
        var today = TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, Settings.TimeZone).ToString("yyyy-MM-dd");
        var effective = Rules.Map.ToDictionary(x => x.Key, x => RolePolicies.Actions.ToDictionary(a => a, a => rc.Permit(x.Key,a,x.Value.Kind==Kind.Single?null:u.EmpKey)));
        return Results.Json(new { today, timeZone = Settings.TimeZone.Id, effective, me = new { key = u.EmpKey, role = u.Role, family = rc.Family, permissionSet = u.PermissionSet, email = u.Email }, reports = rc.MgrOf.Keys.Where(rc.Manages), permissions = rc.Overrides, rules = Rules.Map.ToDictionary(x => x.Key, x => new { kind = (int)x.Value.Kind, w = (int)x.Value.Write }), docs = outDocs });
    }

    [FullySignedIn]
    [HttpPost("sync")]
    public Task<IResult> Sync([FromServices] Db db, [FromServices] Crypto cr, [FromBody] SyncReq req) =>
        db.Database.CreateExecutionStrategy().ExecuteAsync(async () =>
        {
            db.ChangeTracker.Clear();
            await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable);
            var original = U(HttpContext)!;
            var actor = await db.Users.AsNoTracking().FirstOrDefaultAsync(x => x.Id == original.Id && !x.Disabled);
            if (actor == null || actor.Role != original.Role || actor.PermissionSet != original.PermissionSet || !await db.Sessions.AnyAsync(x => x.Id == Sess(HttpContext)!.Id && !x.Revoked)) return Deny();
            HttpContext.Items["u"] = actor;
            var result = await ApplySync(db, cr, req);
            await tx.CommitAsync();
            return result;
        });

    private async Task<IResult> ApplySync(Db db, Crypto cr, SyncReq req)
    {
        var c = HttpContext;
        var u = U(c)!; var rc = await RuleCtx(db, u); var results = new List<object>();
        if (req.Ops == null || req.Ops.Count == 0 || req.Ops.Count > 400) return Deny(400, "Nothing to save.");
        // every change in the batch is saved by one SaveChanges call at the end, so the batch is all-or-nothing
        if (req.Ops.Any(x => x == null) || req.Ops.GroupBy(x => (x.C, x.K)).Any(g => g.Count() > 1)) return Deny(400, "Duplicate operations are not allowed.");
        foreach (var op in req.Ops)
        {
            string where = op.C + "/" + op.K;
            if (op.C == "punch") return Deny(403, "Use the server attendance action endpoint.");
            if (op.C == null || op.K == null || op.K.Length is 0 or > 120 || !Rules.Map.TryGetValue(op.C, out var rule)) return Deny(400, "Unknown record type: " + where);
            if (rule.Kind == Kind.Single && op.K != "_") return Deny(400, "Bad key: " + where);
            var d = await db.Docs.FirstOrDefaultAsync(x => x.Collection == op.C && x.Key == op.K);
            JsonNode? oldJ = d == null ? null : JsonNode.Parse(cr.DecryptText(d.Json)), newJ = op.V;
            if (d == null && newJ == null) continue;
            var owner = rule.Kind == Kind.PerEmp ? op.K : d?.OwnerKey ?? Rules.OwnerOf(rule, op.K, newJ, u.EmpKey);
            if (rule.Kind == Kind.Item && newJ != null && (newJ is not JsonObject || newJ["emp"]?.GetValue<string>() != owner)) return Deny(400, "Record ownership cannot change.");
            if (rule.Kind == Kind.Item && (owner == null || !rc.MgrOf.ContainsKey(owner))) return Deny(400, "Unknown employee.");
            var action = newJ == null ? "delete" : d == null ? "create" : "edit";
            if(op.C=="tix" && (d==null || newJ==null || !rc.IsHR || owner==u.EmpKey)) return Deny(403,"Use the helpdesk submission endpoint; only HR may respond.");
            if(op.C=="tix" && (newJ!["txt"]?.ToString()!=oldJ?["txt"]?.ToString() || newJ["cat"]?.ToString()!=oldJ?["cat"]?.ToString() || newJ["emailStatus"]?.ToString()!=oldJ?["emailStatus"]?.ToString()))return Deny(403,"Ticket details cannot be changed.");
            if (newJ != null && rule.Kind == Kind.PerEmp && op.C == "E" && newJ is not JsonObject) return Deny(400, "Invalid employee data.");
            if (rule.Kind == Kind.PerEmp && !rc.MgrOf.ContainsKey(op.K) && op.C != "E") return Deny(400, "Unknown employee: " + where);
            string? why = op.C == "reqs" ? Rules.CanWriteRequest(rc, oldJ, newJ) : rc.Permit(op.C, action, owner) ? null : "You do not have permission to change this.";
            if (why == null && op.C == "ts" && owner != null) why = await TimesheetGuard.Validate(db, cr, rc, owner, oldJ, newJ, req, Settings.TimeZone);
            if (why == null && op.C == "E" && newJ != null)
            {
                var validation = EmployeeValidation.Validate(newJ);
                if (validation != null) return Deny(400, validation);
                var name = newJ["name"]?.GetValue<string>()?.Trim();
                var manager = newJ["mgr"]?.GetValue<string>();
                var employeeId = newJ["id"]?.GetValue<string>();
                if (string.IsNullOrWhiteSpace(name) || name.Length > 120 || string.IsNullOrWhiteSpace(employeeId) || employeeId.Length > 40 || op.K.Length > 20 || manager == null || !rc.MgrOf.ContainsKey(manager) || !DateOnly.TryParseExact(newJ["doj"]?.GetValue<string>(), "yyyy-MM-dd", out _)) return Deny(400, "Enter a valid employee ID, name, joining date and reporting manager.");
                if (manager == op.K && oldJ?["mgr"]?.GetValue<string>() != manager) return Deny(400, "An employee cannot report to themselves.");
                var seen = new HashSet<string> { op.K }; var parent = manager;
                while (parent != op.K && rc.MgrOf.TryGetValue(parent, out var next) && next != parent && seen.Add(parent)) parent = next;
                if (parent == op.K && manager != op.K) return Deny(400, "Reporting hierarchy contains a cycle.");
                var others = await db.Docs.Where(x => x.Collection == "E" && x.Key != op.K).AsNoTracking().ToListAsync();
                others.AddRange(db.Docs.Local.Where(x => x.Collection == "E" && x.Key != op.K));
                if (others.Any(x => string.Equals(JsonNode.Parse(x.Json)?["id"]?.GetValue<string>(), employeeId, StringComparison.OrdinalIgnoreCase))) return Deny(409, "Employee ID already exists.");
                if (others.Any(x => string.Equals(JsonNode.Parse(x.Json)?["email"]?.GetValue<string>(), newJ["email"]?.GetValue<string>(), StringComparison.OrdinalIgnoreCase))) return Deny(409, "Official email already exists.");
                var linked = await db.Users.FirstOrDefaultAsync(x => x.EmpKey == op.K);
                var managerUser = await db.Users.AsNoTracking().FirstOrDefaultAsync(x => x.EmpKey == manager && !x.Disabled);
                if (manager != op.K && (managerUser == null || !(await RolePolicies.Load(db)).TryGetValue(managerUser.Role, out var managerPolicy) || managerPolicy.Family is not (Roles.Manager or Roles.TeamLead or Roles.SuperAdmin))) return Deny(400, "Choose an active reporting manager with an appropriate role.");
                if (linked?.Role is Roles.Manager or Roles.HR && !await db.Users.AnyAsync(x => x.EmpKey == manager && x.Role == Roles.SuperAdmin && !x.Disabled)) return Deny(400, "Managers and HR must report directly to an active Super Admin.");
                if (linked != null && !string.Equals(linked.Email, newJ["email"]?.GetValue<string>(), StringComparison.OrdinalIgnoreCase)) return Deny(400, "Official email must match the existing login. Contact Super Admin to change login identity.");
                if (linked != null && newJ["employmentStatus"]?.GetValue<string>() is ("Inactive" or "Separated")) { if (linked.Role == Roles.SuperAdmin) return Deny(403, "Super Admin account status must be managed through Users and Security."); linked.Disabled = true; foreach(var session in await db.Sessions.Where(x=>x.UserId==linked.Id&&!x.Revoked).ToListAsync()) session.Revoked=true; }
                rc.MgrOf[op.K] = manager;
            }
            if (why == null && op.C == "docs" && newJ != null)
            {
                if (newJ is not JsonArray list || list.Count > 100) return Deny(400, "Invalid document checklist.");
                var previous = oldJ as JsonArray ?? new JsonArray();
                var names = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                foreach (var item in list)
                {
                    if (item is not JsonObject obj) return Deny(400, "Invalid document item.");
                    var name = obj["n"]?.GetValue<string>(); var status = obj["st"]?.GetValue<string>();
                    if (string.IsNullOrWhiteSpace(name) || !names.Add(name) || status is not ("Pending" or "Uploaded" or "Verified" or "Rejected")) return Deny(400, "Invalid document name or status.");
                    var prior = previous.FirstOrDefault(x => x?["n"]?.GetValue<string>() == name);
                    if (JsonNode.DeepEquals(prior, item)) continue;
                    if (status == "Uploaded" || status == "Verified")
                    {
                        if (!Guid.TryParse(obj["fileId"]?.GetValue<string>(), out var fileId) || !await db.Files.AnyAsync(x => x.Id == fileId && x.EmpKey == owner && x.Context == "document:" + name && x.DeletedAt == null)) return Deny(400, "Upload the actual supporting file before changing its status.");
                    }
                    if (owner == u.EmpKey && !rc.IsSA && !rc.IsHR)
                    {
                        if (status != "Uploaded" && !(status == "Pending" && prior == null)) return Deny(403, "Only an authorized reviewer can change verification status.");
                        if (prior?["st"]?.GetValue<string>() == "Verified") return Deny(403, "An approved document cannot be replaced without HR review.");
                    }
                    if (status == "Verified" && (owner == u.EmpKey || !rc.Permit("docs", "approve", owner) || !(rc.IsHR || rc.IsSA) || prior?["st"]?.GetValue<string>() != "Uploaded")) return Deny(403, "Only an authorized reviewer can verify uploaded documents.");
                    if (status == "Rejected" && (owner == u.EmpKey || !rc.Permit("docs", "reject", owner) || !(rc.IsHR || rc.IsSA) || string.IsNullOrWhiteSpace(obj["why"]?.GetValue<string>()))) return Deny(403, "A reviewer and rejection reason are required.");
                }
                if (previous.Any(x => !names.Contains(x?["n"]?.GetValue<string>() ?? ""))) return Deny(403, "Document history cannot be removed.");
            }
            if (why == null && op.C == "routing" && newJ != null && (newJ is not JsonObject routes || routes.Any(kv => !Rules.DefaultRouting.ContainsKey(kv.Key) || kv.Value?.GetValue<string>() is not ("mgr" or "hr" or "dir" or "mgr,hr" or "hr,dir" or "mgr,hr,dir")))) return Deny(400, "Invalid approval route.");
            if (why == null && op.C == "pkg" && newJ != null && owner == u.EmpKey && !(rc.IsHR || rc.IsSA))
            {
                var status = newJ["st"]?.GetValue<string>(); var prior = oldJ?["st"]?.GetValue<string>() ?? "Draft";
                if (status is not ("Draft" or "Returned" or "Submitted") || prior == "Completed" || prior == "Submitted" && status != "Submitted") return Deny(403, "Only HR may complete or return onboarding.");
            }
            if (why != null) { Log(db, c, "doc.denied", where, why); db.ChangeTracker.Entries().Where(e => e.Entity is not Audit).ToList().ForEach(e => e.State = EntityState.Detached); await db.SaveChangesAsync(); return Deny(403, why); }
            if (d != null && op.Ver != d.Version) return Results.Json(new { error = "Someone else changed this at the same time. The page has been refreshed; please repeat your last step.", conflict = where }, statusCode: 409);
            if (newJ == null)
            {
                if (op.C == "E" || op.C == "docs" || op.C == "pkg" || op.C == "reqs" || rule.Kind != Kind.Item && !rc.IsHR) { return Deny(403, "This record cannot be deleted."); }
                db.Docs.Remove(d!); Log(db, c, "doc.delete", where); results.Add(new { c = op.C, k = op.K, ver = 0 }); continue;
            }
            var text = newJ.ToJsonString(); if (text.Length > 600_000) return Deny(400, "That record is too large: " + where);
            var stored = rule.Encrypted || (rule.Kind != Kind.Single && op.C != "E") ? cr.EncryptText(text) : text;   // every employee-level record is encrypted at rest; only the directory entry and shared settings are plain
            string detail = op.C == "reqs" ? $"{oldJ?["st"]?.ToString() ?? "(new)"} -> {newJ["st"]} · {newJ["kind"]}" : oldJ == null ? "created" : "updated";
            if (d == null) { d = new Doc { Collection = op.C, Key = op.K, OwnerKey = owner, Version = 0 }; db.Docs.Add(d); }
            d.Json = stored; d.Version++; d.UpdatedAt = DateTime.UtcNow; d.UpdatedBy = u.Email;
            Log(db, c, "doc.write", where, detail); results.Add(new { c = op.C, k = op.K, ver = d.Version });
        }
        // Validate the complete staged batch, not a browser-supplied readiness flag.
        foreach (var op in req.Ops.Where(x => x.V != null && (x.C is "reqs" or "pkg")))
        {
            var value = op.V!;
            var isRequest = op.C == "reqs" && value["kind"]?.GetValue<string>() == "onboard";
            var isPackage = op.C == "pkg";
            var status = value["st"]?.GetValue<string>();
            if (isRequest && status is ("Pending" or "Approved") || isPackage && status is ("Submitted" or "Completed"))
            {
                var employee = isRequest ? value["emp"]!.GetValue<string>() : op.K!;
                var final = status is "Approved" or "Completed";
                var reason = await OnboardingGuard.Check(db, cr, employee, final, DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, Settings.TimeZone)));
                if (reason != null) return Deny(400, reason);
                if (isPackage && final)
                {
                    var requests = db.Docs.Local.Where(x => x.Collection == "reqs" && x.OwnerKey == employee).ToList();
                    requests.AddRange(await db.Docs.Where(x => x.Collection == "reqs" && x.OwnerKey == employee).ToListAsync());
                    if (!requests.Any(x => { var r = JsonNode.Parse(cr.DecryptText(x.Json)); return r?["kind"]?.GetValue<string>() == "onboard" && r?["st"]?.GetValue<string>() == "Approved"; })) return Deny(400, "Onboarding requires final workflow approval.");
                }
            }
        }
        try { await db.SaveChangesAsync(); }
        catch (DbUpdateException) { return Results.Json(new { error = "Someone else changed this at the same time. The page has been refreshed; please repeat your last step." }, statusCode: 409); }
        return Results.Json(new { ok = true, results });
    }

    [FullySignedIn]
    [HttpPost("note")]
    public async Task<IResult> Note([FromServices] Db db, [FromBody] NoteReq r)
    {
        var c = HttpContext; Log(db, c, "app", "", r.M ?? ""); await db.SaveChangesAsync(); return Results.Json(new { ok = true });
    }

    [FullySignedIn]
    [HttpPost("files")]
    public async Task<IResult> FilesUpload([FromServices] Db db, [FromServices] Crypto cr)
    {
        var c = HttpContext;
        var u = U(c)!; var form = await c.Request.ReadFormAsync(); var f = form.Files.FirstOrDefault(); var emp = form["emp"].ToString(); var ctxName = form["ctx"].ToString();
        if (f == null || f.Length == 0) return Deny(400, "Choose a file.");
        if (f.Length > 10 * 1024 * 1024) return Deny(400, "The file is larger than 10 MB.");
        var rc = await RuleCtx(db, u); if (!rc.MgrOf.ContainsKey(emp) || !rc.Permit("docs", "create", emp)) return Deny(403, "You cannot upload for this employee.");
        if (ctxName.Length > 120) return Deny(400, "Document context is too long.");
        var name = Path.GetFileName(f.FileName.Replace('\\', '/')); var ext = Path.GetExtension(name).ToLowerInvariant();
        if (ctxName == "profile-photo" && (ext is not (".jpg" or ".jpeg" or ".png") || f.Length > 5 * 1024 * 1024)) return Deny(400, "Choose a JPG or PNG photo up to 5 MB.");
        if (!okTypes.ContainsKey(ext)) return Deny(400, "Upload a PDF, JPG, PNG or DOCX file.");
        using var ms = new MemoryStream(); await f.CopyToAsync(ms); var bytes = ms.ToArray();
        if (!Magic(ext, bytes)) return Deny(400, "That file does not look like a real " + ext.TrimStart('.').ToUpperInvariant() + " file.");
        var fb = new FileBlob { Id = Guid.NewGuid(), EmpKey = emp, Name = name.Length > 250 ? name[^250..] : name, ContentType = okTypes[ext], Size = bytes.Length, Sha256 = Sec.Sha256Hex(bytes), Context = ctxName.Length > 120 ? ctxName[..120] : ctxName, Data = cr.Encrypt(bytes), UploadedBy = u.Email, At = DateTime.UtcNow };
        db.Files.Add(fb); Log(db, c, "file.upload", emp + "/" + fb.Name, $"{fb.Context} · {fb.Size} bytes · sha256 {fb.Sha256[..12]}"); await db.SaveChangesAsync();
        return Results.Json(new { id = fb.Id, name = fb.Name });
    }

    [FullySignedIn]
    [HttpGet("files")]
    public async Task<IResult> FilesList([FromServices] Db db, string emp)
    {
        var c = HttpContext;
        var u = U(c)!; var rc = await RuleCtx(db, u); if (!rc.Permit("docs", "view", emp)) return Deny(403, "Not allowed.");
        return Results.Json(await db.Files.Where(x => x.EmpKey == emp && x.DeletedAt == null).OrderByDescending(x => x.At).Select(x => new { x.Id, x.Name, x.Size, x.Context, x.UploadedBy, x.At }).ToListAsync());
    }

    [FullySignedIn]
    [HttpGet("files/{id:guid}")]
    public async Task<IResult> Download([FromServices] Db db, [FromServices] Crypto cr, Guid id)
    {
        var c = HttpContext;
        var u = U(c)!; var fb = await db.Files.FirstOrDefaultAsync(x => x.Id == id && x.DeletedAt == null); if (fb == null) return Results.NotFound();
        var rc = await RuleCtx(db, u); if (!rc.Permit("docs", "download", fb.EmpKey)) return Deny(403, "Not allowed.");
        Log(db, c, "file.download", fb.EmpKey + "/" + fb.Name); await db.SaveChangesAsync();
        c.Response.Headers["Content-Security-Policy"] = "default-src 'none'; sandbox";
        return Results.File(cr.Decrypt(fb.Data), fb.ContentType, fb.Name);
    }

    [FullySignedIn]
    [HttpGet("profile-photo/{id:guid}")]
    public async Task<IResult> ProfilePhoto([FromServices] Db db, [FromServices] Crypto cr, Guid id)
    {
        var c = HttpContext; var u = U(c)!;
        var photo = await db.Files.FirstOrDefaultAsync(x => x.Id == id && x.DeletedAt == null && (x.Context == "profile-photo" || x.Context == "document:Passport-size photograph"));
        if (photo == null || photo.ContentType is not ("image/jpeg" or "image/png")) return Results.NotFound();
        var rc = await RuleCtx(db, u);
        if (!rc.Permit("docs", "view", photo.EmpKey) || !rc.Permit("docs", "download", photo.EmpKey)) return Results.NotFound();
        c.Response.Headers["Cache-Control"] = "private, no-store";
        c.Response.Headers["X-Content-Type-Options"] = "nosniff";
        Log(db, c, "profile.photo.view", photo.EmpKey + "/" + photo.Id); await db.SaveChangesAsync();
        return Results.File(cr.Decrypt(photo.Data), photo.ContentType);
    }

    [FullySignedIn]
    [HttpDelete("files/{id:guid}")]
    public async Task<IResult> DeleteFile([FromServices] Db db, [FromServices] Crypto crypto, Guid id)
    {
        var u = U(HttpContext)!; var rc = await RuleCtx(db, u);
        var file = await db.Files.FirstOrDefaultAsync(x => x.Id == id && x.DeletedAt == null);
        if (file == null || !rc.Permit("docs", "delete", file.EmpKey)) return Results.NotFound();
        if (!file.Context.StartsWith("document:", StringComparison.Ordinal)) return Deny(409, "This attachment is retained with its original record.");
        var pkg = await db.Docs.FirstOrDefaultAsync(x => x.Collection == "pkg" && x.Key == file.EmpKey);
        var status = pkg == null ? "Draft" : JsonNode.Parse(crypto.DecryptText(pkg.Json))?["st"]?.GetValue<string>();
        if (status is not ("Draft" or "Returned")) return Deny(409, "Submitted or completed documents are retained.");
        var checklist = await db.Docs.FirstOrDefaultAsync(x => x.Collection == "docs" && x.Key == file.EmpKey);
        if (checklist != null && JsonNode.Parse(crypto.DecryptText(checklist.Json)) is JsonArray docs)
        {
            var current = docs.FirstOrDefault(x => x?["fileId"]?.GetValue<string>() == id.ToString());
            if (current != null)
            {
                if (current["st"]?.GetValue<string>() == "Verified") return Deny(409, "Approved documents are retained.");
                current["st"] = "Pending"; current["why"] = ""; current.AsObject().Remove("fileId");
                checklist.Json = crypto.EncryptText(docs.ToJsonString()); checklist.Version++; checklist.UpdatedAt = DateTime.UtcNow; checklist.UpdatedBy = u.Email;
            }
        }
        file.DeletedAt = DateTime.UtcNow; file.DeletedBy = u.Email;
        Log(db, HttpContext, "file.delete", file.Id.ToString(), "Soft-deleted draft attachment; encrypted content retained");
        await db.SaveChangesAsync(); return Results.Json(new { ok = true });
    }

    [FullySignedIn]
    [HttpGet("audit")]
    public async Task<IResult> AuditLog([FromServices] Db db, int? take, string? q)
    {
        var c = HttpContext;
        var u = U(c)!; if (u.Role != Roles.SuperAdmin) return Deny(403, "Not allowed.");
        var query = db.Audit.AsNoTracking().AsQueryable();
        if (u.Role != Roles.SuperAdmin) query = query.Where(a => !a.Action.StartsWith("auth.") && !a.Action.StartsWith("user."));
        if (!string.IsNullOrWhiteSpace(q)) query = query.Where(a => a.Email.Contains(q) || a.Action.Contains(q) || a.Target.Contains(q) || a.Detail.Contains(q));
        return Results.Json(await query.OrderByDescending(a => a.Id).Take(Math.Clamp(take ?? 200, 1, 1000)).ToListAsync());
    }

    [FullySignedIn, ManageUsers]
    [HttpGet("next-key")]
    public IResult EmployeeKey([FromServices] Db db)
        => Results.Json(new { key = NextKey(db) });
}
