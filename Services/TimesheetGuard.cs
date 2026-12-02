using System.Globalization;
using System.Text.Json.Nodes;
using Microsoft.EntityFrameworkCore;
namespace PeoplePortal;

// Preserve submitted/approved attendance and prevent a browser from inventing an approval.
public static class TimesheetGuard
{
    static string? Text(JsonNode? node, string key)=>node is JsonObject obj?obj[key]?.ToString():null;
    static bool Hours(JsonNode? node,out double hours) => double.TryParse(Text(node,"h"),NumberStyles.Float,CultureInfo.InvariantCulture,out hours)&&double.IsFinite(hours)&&hours>=0&&hours<=24;
    static long Stamp(JsonNode? node,string key)=>node?[key]?.GetValue<long>()??0;
    public static async Task<string?> Validate(Db db,Crypto cr,Rules.Ctx context,string owner,JsonNode? oldValue,JsonNode? newValue,SyncReq batch,TimeZoneInfo zone)
    {
        if(newValue is not JsonObject next)return "Timesheet history cannot be deleted.";
        var prior=oldValue as JsonObject??new JsonObject();
        if(prior.Any(x=>!next.ContainsKey(x.Key)))return "Timesheet history cannot be removed.";
        var self=owner==context.U.EmpKey;
        var today=DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow,zone));
        foreach(var (date,node) in next){
            var previous=prior[date];if(JsonNode.DeepEquals(previous,node))continue;
            if(node is not JsonObject entry||!DateOnly.TryParseExact(date,"yyyy-MM-dd",out var parsed)||parsed>today)return "Invalid timesheet date.";
            var before=Text(previous,"st");var after=Text(entry,"st");
            if(self){
                if(before=="lwp"&&after=="lwp-req"){
                    if(!batch.Ops!.Any(x=>x.C=="reqs"&&Text(x.V,"emp")==owner&&Text(x.V,"kind")=="lwp"&&Text(x.V,"st")=="Pending"&&Text(x.V?["data"],"d")==date))return "Submit the LWP reversal request.";
                    var a=previous!.DeepClone().AsObject();var b=entry.DeepClone().AsObject();a.Remove("st");b.Remove("st");if(!JsonNode.DeepEquals(a,b))return "LWP history cannot be altered.";
                    continue;
                }
                if(before is "submitted" or "approved" or "lwp" or "lwp-req")return "This timesheet entry is locked. Request an attendance correction.";
                if(after is not ("draft" or "submitted")||!Hours(entry,out var hours)||after=="submitted"&&(hours<=0||!context.Permit("ts","submit",owner)))return "Enter valid hours and submit with your attendance permission.";
                var punch=await db.Docs.AsNoTracking().FirstOrDefaultAsync(x=>x.Collection=="punchHistory"&&x.Key==owner+":"+date);
                var raw=punch==null?null:JsonNode.Parse(cr.DecryptText(punch.Json));
                if(raw==null){var latest=await db.Docs.AsNoTracking().FirstOrDefaultAsync(x=>x.Collection=="punch"&&x.Key==owner);if(latest!=null){var value=JsonNode.Parse(cr.DecryptText(latest.Json));var at=Stamp(value,"in");if(at>0&&TimeZoneInfo.ConvertTime(DateTimeOffset.FromUnixTimeMilliseconds(at),zone).ToString("yyyy-MM-dd")==date)raw=value;}}
                if(raw!=null){
                    var start=Stamp(raw,"in");var end=Stamp(raw,"out");
                    if(end==0&&after=="submitted")return "Punch out before submitting this date.";
                    if(end>0){var breaks=(raw["breaks"] as JsonArray??new JsonArray()).Sum(b=>Stamp(b,"end")-Stamp(b,"start"));var actual=Math.Round((end-start-breaks)/3600000d,2);if(Math.Abs(hours-actual)>.02)return "Entered hours differ from recorded punches. Request attendance reconciliation.";
                        entry["h"]=actual;entry["in"]=TimeZoneInfo.ConvertTime(DateTimeOffset.FromUnixTimeMilliseconds(start),zone).ToString("HH:mm");entry["out"]=TimeZoneInfo.ConvertTime(DateTimeOffset.FromUnixTimeMilliseconds(end),zone).ToString("HH:mm");}
                }
                // A punch does not establish physical office presence; never accept arbitrary client office-hour credit.
                entry["sw"]=Math.Min(hours,double.TryParse(Text(previous,"sw"),NumberStyles.Float,CultureInfo.InvariantCulture,out var office)?Math.Max(0,office):0);
                entry.Remove("correctionId");
            }else{
                if(before=="lwp-req"&&after is ("draft" or "lwp")&&batch.Ops!.Any(x=>x.C=="reqs"&&Text(x.V,"emp")==owner&&Text(x.V,"kind")=="lwp"&&Text(x.V?["data"],"d")==date&&Text(x.V,"st")== (after=="draft"?"Approved":"Rejected")))continue;
                if(before!="submitted"||after is not ("approved" or "referred")||!context.Permit("ts",after=="approved"?"approve":"return",owner))return "Only assigned reviewers may decide submitted timesheets.";
                if(after=="referred"&&string.IsNullOrWhiteSpace(Text(entry,"why")))return "A return reason is required.";
                var a=previous!.DeepClone().AsObject();var b=entry.DeepClone().AsObject();a.Remove("st");a.Remove("why");b.Remove("st");b.Remove("why");if(!JsonNode.DeepEquals(a,b))return "Reviewers cannot alter recorded hours. Use attendance reconciliation.";
            }
        }
        return null;
    }
}
