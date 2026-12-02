using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Data;
using System.Text.Json.Nodes;
namespace PeoplePortal;
[ApiController, Route("api/attendance")]
public sealed class AttendanceController(PortalSettings settings) : PortalControllerBase(settings)
{
    public record PunchInput(string Action, string? Type);
    public record CorrectionInput(string Date, DateTimeOffset In, DateTimeOffset Out, int BreakMinutes, string Reason);
    public record DecisionInput(string Decision, string Reason);
    private static long N(JsonNode? n, string key) => n?[key]?.GetValue<long>() ?? 0;
    private static string Day(long t, TimeZoneInfo zone) => TimeZoneInfo.ConvertTime(DateTimeOffset.FromUnixTimeMilliseconds(t), zone).ToString("yyyy-MM-dd");
    private static void Store(Db db, Crypto cr, Doc? doc, string collection, string key, string owner, JsonNode value, string email) {
        if(doc == null){doc = new Doc{Collection=collection,Key=key,OwnerKey=owner};db.Docs.Add(doc);}
        doc.Json=cr.EncryptText(value.ToJsonString());doc.Version++;doc.UpdatedAt=DateTime.UtcNow;doc.UpdatedBy=email;
    }
    [FullySignedIn, HttpPost("punch")]
    public Task<IResult> Punch([FromServices] Db db,[FromServices] Crypto cr,[FromBody] PunchInput input) => db.Database.CreateExecutionStrategy().ExecuteAsync(async () => {
        db.ChangeTracker.Clear(); await using var tx=await db.Database.BeginTransactionAsync(IsolationLevel.Serializable);
        var u=U(HttpContext)!; var rc=await RuleCtx(db,u); var k=u.EmpKey;
        if(!rc.MgrOf.ContainsKey(k))return Deny(403,"Employee profile is not available.");
        var doc=await db.Docs.SingleOrDefaultAsync(x=>x.Collection=="punch"&&x.Key==k);
        if(!rc.Permit("punch","view",k)||!rc.Permit("punch",input.Action=="in"?"create":"edit",k))return Deny(403,"Attendance permission is required.");
        var p=doc==null?null:JsonNode.Parse(cr.DecryptText(doc.Json)); var now=DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(); var today=Day(now,Settings.TimeZone);
        if(input.Action=="in"){
            if(p!=null&&(N(p,"out")==0||Day(N(p,"in"),Settings.TimeZone)==today))return Deny(409,"A shift is already open or completed for today.");
            if(p!=null){var priorKey=k+":"+Day(N(p,"in"),Settings.TimeZone);var priorHist=await db.Docs.SingleOrDefaultAsync(x=>x.Collection=="punchHistory"&&x.Key==priorKey);if(priorHist==null)Store(db,cr,null,"punchHistory",priorKey,k,p,u.Email);}
            p=new JsonObject{["in"]=now,["out"]=0L,["breaks"]=new JsonArray()};
        }else{
            if(p==null||N(p,"out")!=0)return Deny(409,"Punch in first; this shift is not open.");
            var breaks=p["breaks"]!.AsArray();var active=breaks.LastOrDefault(x=>N(x,"end")==0);
            if(input.Action=="break-start"){
                if(active!=null||input.Type is not ("Lunch" or "Tea" or "Personal"))return Deny(400,"Choose a break type; end any active break first.");
                breaks.Add(new JsonObject{["type"]=input.Type,["start"]=now,["end"]=0L});
            }else if(input.Action=="break-end") {if(active==null)return Deny(409,"No active break.");active["end"]=now;}
            else if(input.Action=="out"){if(active!=null)active["end"]=now;p["out"]=now;}
            else return Deny(400,"Unknown attendance action.");
        }
        var date=Day(N(p,"in"),Settings.TimeZone);var key=k+":"+date;
        var hist=await db.Docs.SingleOrDefaultAsync(x=>x.Collection=="punchHistory"&&x.Key==key);
        Store(db,cr,doc,"punch",k,k,p!,u.Email);Store(db,cr,hist,"punchHistory",key,k,p!,u.Email);
        if(input.Action=="out"){
            var t=await db.Docs.SingleOrDefaultAsync(x=>x.Collection=="ts"&&x.Key==k);var days=t==null?new JsonObject():JsonNode.Parse(cr.DecryptText(t.Json))!.AsObject();
            if(rc.Permit("ts",t==null?"create":"edit",k)&&days[date]?["st"]?.GetValue<string>() is not ("submitted" or "approved")){
                var bm=p!["breaks"]!.AsArray().Sum(b=>N(b,"end")-N(b,"start"));var h=Math.Round((now-N(p,"in")-bm)/3600000d,2);
                days[date]=new JsonObject{["h"]=h,["st"]="draft",["sw"]=0,["in"]=TimeZoneInfo.ConvertTime(DateTimeOffset.FromUnixTimeMilliseconds(N(p,"in")),Settings.TimeZone).ToString("HH:mm"),["out"]=TimeZoneInfo.ConvertTime(DateTimeOffset.FromUnixTimeMilliseconds(now),Settings.TimeZone).ToString("HH:mm")};
                Store(db,cr,t,"ts",k,k,days,u.Email);
            }
        }
        Log(db,HttpContext,"attendance."+input.Action,key);await db.SaveChangesAsync();await tx.CommitAsync();return Results.Json(new{ok=true});
    });
    [FullySignedIn, HttpGet("history")]
    public async Task<IResult> History([FromServices] Db db,[FromServices] Crypto cr){
        var u=U(HttpContext)!;var rc=await RuleCtx(db,u);var rows=new List<object>();var seen=new HashSet<string>();
        // Prioritize original daily event history; operational punch state can be closed by reconciliation.
        foreach(var d in await db.Docs.AsNoTracking().Where(x=>x.Collection=="punchHistory"||x.Collection=="punch").OrderBy(x=>x.Collection=="punchHistory"?0:1).ToListAsync()){
            var owner=d.OwnerKey??d.Key;if(!rc.Permit("punch","view",owner))continue;
            var p=JsonNode.Parse(cr.DecryptText(d.Json));if(N(p,"in")<=0)continue;var date=Day(N(p,"in"),Settings.TimeZone);if(!seen.Add(owner+":"+date))continue;rows.Add(new{emp=owner,date,punch=p});
        }
        return Results.Json(rows);
    }
    [FullySignedIn, HttpPost("correction")]
    public async Task<IResult> Correction([FromServices] Db db,[FromServices] Crypto cr,[FromBody] CorrectionInput input){
        var u=U(HttpContext)!;var rc=await RuleCtx(db,u);if(!rc.Permit("punch","view",u.EmpKey)||!rc.Permit("reqs","submit",u.EmpKey))return Deny(403,"Not allowed.");
        if(!DateOnly.TryParseExact(input.Date,"yyyy-MM-dd",out _)||Day(input.In.ToUnixTimeMilliseconds(),Settings.TimeZone)!=input.Date||input.Out<=input.In||input.Out>DateTimeOffset.UtcNow||input.Out-input.In>TimeSpan.FromHours(24)||input.BreakMinutes<0||input.BreakMinutes>(input.Out-input.In).TotalMinutes||string.IsNullOrWhiteSpace(input.Reason)||input.Reason.Length>1000)return Deny(400,"Enter valid punch times, break minutes and a reason.");
        var pending=await db.Docs.AsNoTracking().Where(x=>x.Collection=="attendanceCorrection"&&x.OwnerKey==u.EmpKey).ToListAsync();
        if(pending.Any(x=>{var a=JsonNode.Parse(cr.DecryptText(x.Json));return a?["date"]?.ToString()==input.Date&&a?["status"]?.ToString()=="Pending";}))return Deny(409,"A correction is already pending for this date.");
        var key=Guid.NewGuid().ToString("N");var value=new JsonObject{["date"]=input.Date,["in"]=input.In.ToUnixTimeMilliseconds(),["out"]=input.Out.ToUnixTimeMilliseconds(),["breakMinutes"]=input.BreakMinutes,["reason"]=input.Reason,["status"]="Pending"};
        Store(db,cr,null,"attendanceCorrection",key,u.EmpKey,value,u.Email);Log(db,HttpContext,"attendance.correction.submit",key);await db.SaveChangesAsync();return Results.Json(new{ok=true});
    }
    [FullySignedIn, HttpGet("corrections")]
        public async Task<IResult> Corrections([FromServices] Db db,[FromServices] Crypto cr){var u=U(HttpContext)!;var rc=await RuleCtx(db,u);var rows=new List<object>();foreach(var d in await db.Docs.AsNoTracking().Where(x=>x.Collection=="attendanceCorrection").ToListAsync())if(rc.Permit("punch","view",d.OwnerKey))rows.Add(new{id=d.Key,emp=d.OwnerKey,value=JsonNode.Parse(cr.DecryptText(d.Json)),canReview=d.OwnerKey!=u.EmpKey&&(rc.IsSA||rc.IsManager&&rc.Manages(d.OwnerKey))&&(rc.Permit("reqs","approve",d.OwnerKey)||rc.Permit("reqs","reject",d.OwnerKey))});return Results.Json(rows);}
    [FullySignedIn, HttpPost("correction/{id}")]
    public Task<IResult> Decide([FromServices] Db db,[FromServices] Crypto cr,string id,[FromBody] DecisionInput input)=>db.Database.CreateExecutionStrategy().ExecuteAsync(async()=>{
        db.ChangeTracker.Clear();await using var tx=await db.Database.BeginTransactionAsync(IsolationLevel.Serializable);var u=U(HttpContext)!;var rc=await RuleCtx(db,u);var d=await db.Docs.SingleOrDefaultAsync(x=>x.Collection=="attendanceCorrection"&&x.Key==id);if(d==null)return Results.NotFound();var owner=d.OwnerKey!;
         if(owner==u.EmpKey||!(rc.IsSA||rc.IsManager&&rc.Manages(owner))||!rc.Permit("reqs",input.Decision=="Approved"?"approve":"reject",owner))return Deny(403,"Not authorized to review this request.");
        var v=JsonNode.Parse(cr.DecryptText(d.Json))!;if(v["status"]!.GetValue<string>()!="Pending"||input.Decision is not ("Approved" or "Rejected")||string.IsNullOrWhiteSpace(input.Reason)||input.Reason.Length>1000)return Deny(400,"A pending request and review comment are required.");
        v["status"]=input.Decision;v["reviewer"]=u.Email;v["comment"]=input.Reason;v["reviewedAt"]=DateTimeOffset.UtcNow.ToString("O");Store(db,cr,d,"attendanceCorrection",id,owner,v,u.Email);
        if(input.Decision=="Approved"){
            if(!rc.Permit("ts","approve",owner))return Deny(403,"Timesheet approval permission is required.");
            var date=v["date"]!.GetValue<string>();var t=await db.Docs.SingleOrDefaultAsync(x=>x.Collection=="ts"&&x.Key==owner);var days=t==null?new JsonObject():JsonNode.Parse(cr.DecryptText(t.Json))!.AsObject();var h=Math.Round((N(v,"out")-N(v,"in"))/3600000d-v["breakMinutes"]!.GetValue<int>()/60d,2);
            days[date]=new JsonObject{["h"]=h,["st"]="approved",["sw"]=0,["in"]=TimeZoneInfo.ConvertTime(DateTimeOffset.FromUnixTimeMilliseconds(N(v,"in")),Settings.TimeZone).ToString("HH:mm"),["out"]=TimeZoneInfo.ConvertTime(DateTimeOffset.FromUnixTimeMilliseconds(N(v,"out")),Settings.TimeZone).ToString("HH:mm"),["correctionId"]=id};Store(db,cr,t,"ts",owner,owner,days,u.Email);
            // An approved missed-punch-out correction must unblock the next shift, without changing raw history.
            var active=await db.Docs.SingleOrDefaultAsync(x=>x.Collection=="punch"&&x.Key==owner);
            if(active!=null){var raw=JsonNode.Parse(cr.DecryptText(active.Json));if(raw!=null&&N(raw,"in")>0&&Day(N(raw,"in"),Settings.TimeZone)==date){
                var historyKey=owner+":"+date;var archived=await db.Docs.SingleOrDefaultAsync(x=>x.Collection=="punchHistory"&&x.Key==historyKey);
                if(archived==null)Store(db,cr,null,"punchHistory",historyKey,owner,raw,u.Email);
                raw["in"]=N(v,"in");raw["out"]=N(v,"out");raw["correctionId"]=id;raw["correctedBreakMinutes"]=v["breakMinutes"]!.GetValue<int>();
                Store(db,cr,active,"punch",owner,owner,raw,u.Email);
            }}
        }
        Log(db,HttpContext,"attendance.correction."+input.Decision.ToLowerInvariant(),id);await db.SaveChangesAsync();await tx.CommitAsync();return Results.Json(new{ok=true});
    });
}
