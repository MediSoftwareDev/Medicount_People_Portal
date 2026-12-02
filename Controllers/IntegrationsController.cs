using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Net;
using System.Net.Mail;
using System.Net.Http.Json;
using Microsoft.Extensions.Caching.Memory;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
namespace PeoplePortal;
[ApiController,Route("api")]
public sealed class IntegrationsController(PortalSettings settings,IConfiguration config,IHttpClientFactory clients,IMemoryCache cache):PortalControllerBase(settings)
{
    public record TicketInput(string Category,string Question);
    [FullySignedIn,HttpPost("helpdesk")]
    public async Task<IResult> Helpdesk([FromServices] Db db,[FromServices] Crypto cr,[FromBody] TicketInput input){
        var u=U(HttpContext)!;var rc=await RuleCtx(db,u);if(!rc.Permit("tix","create",u.EmpKey))return Deny(403,"Not permitted.");
        if(string.IsNullOrWhiteSpace(input.Category)||input.Category.Length>80||string.IsNullOrWhiteSpace(input.Question)||input.Question.Length>4000)return Deny(400,"Enter a category and a question (up to 4000 characters).");
        var id="HD-"+Guid.NewGuid().ToString("N");var v=new JsonObject{["id"]=id,["emp"]=u.EmpKey,["cat"]=input.Category,["txt"]=input.Question,["st"]="Open",["reply"]="",["emailStatus"]="Pending"};
        var d=new Doc{Collection="tix",Key=id,OwnerKey=u.EmpKey,Json=cr.EncryptText(v.ToJsonString()),Version=1,UpdatedAt=DateTime.UtcNow,UpdatedBy=u.Email};db.Docs.Add(d);Log(db,HttpContext,"helpdesk.create",id);await db.SaveChangesAsync();
        var sent=await Notify(id);v["emailStatus"]=sent?"Sent":"Failed";d.Json=cr.EncryptText(v.ToJsonString());d.Version++;Log(db,HttpContext,sent?"helpdesk.email.sent":"helpdesk.email.failed",id);await db.SaveChangesAsync();return Results.Json(new{id,emailSent=sent});
    }
    private async Task<bool> Notify(string id){
        try{
            if(config["Helpdesk:Transport"]=="Graph"){
                var g=config.GetSection("Helpdesk:Graph");var sender=g["From"];var recipient=config["Helpdesk:To"];
                if(!Guid.TryParse(g["TenantId"],out var tenant)||!MailAddress.TryCreate(sender,out _)||!MailAddress.TryCreate(recipient,out _))return false;
                using var http=clients.CreateClient("Graph");using var tokenResponse=await http.PostAsync($"https://login.microsoftonline.com/{tenant}/oauth2/v2.0/token",new FormUrlEncodedContent(new Dictionary<string,string>{{"grant_type","client_credentials"},{"client_id",g["ClientId"]??""},{"client_secret",g["ClientSecret"]??""},{"scope","https://graph.microsoft.com/.default"}}));
                tokenResponse.EnsureSuccessStatusCode();var token=JsonNode.Parse(await tokenResponse.Content.ReadAsStringAsync())?["access_token"]?.GetValue<string>();if(string.IsNullOrWhiteSpace(token))return false;
                using var req=new HttpRequestMessage(HttpMethod.Post,"https://graph.microsoft.com/v1.0/users/"+Uri.EscapeDataString(sender!)+"/sendMail");req.Headers.Authorization=new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer",token);
                req.Content=JsonContent.Create(new{message=new{subject="Medicount Inaivo HR helpdesk: "+id,body=new{contentType="Text",content="A new helpdesk ticket is available. Sign into Medicount Inaivo HR Helpdesk to review the request. Reference: "+id},toRecipients=new[]{new{emailAddress=new{address=recipient}}}},saveToSentItems=true});
                using var result=await http.SendAsync(req);return result.IsSuccessStatusCode;
            }
            var s=config.GetSection("Helpdesk:Smtp");var host=s["Host"];var from=s["From"];var to=config["Helpdesk:To"];
            if(string.IsNullOrWhiteSpace(host)||string.IsNullOrWhiteSpace(from)||string.IsNullOrWhiteSpace(to))return false;
            using var smtp=new SmtpClient(host,s.GetValue("Port",587)){EnableSsl=true,Timeout=15000};
            if(!string.IsNullOrWhiteSpace(s["Username"]))smtp.Credentials=new NetworkCredential(s["Username"],s["Password"]);
            using var msg=new MailMessage(from,to,"Medicount Inaivo HR helpdesk: "+id,"A new helpdesk ticket is available. Sign into Medicount Inaivo HR Helpdesk to review the request. Reference: "+id);
            await smtp.SendMailAsync(msg).WaitAsync(TimeSpan.FromSeconds(20));return true;
        }catch{return false;}
    }
    private static bool Digits(string? x)=>x!=null&&Regex.IsMatch(x,@"^\d{1,30}$");
    private string? EmployeeId(string key){var id=config["Zoho:EmployeeMap:"+key];return Digits(id)&&config.GetSection("Zoho:EmployeeMap").GetChildren().Count(x=>x.Value==id)==1?id:null;}
    private string Folder=>config["Zoho:PayslipFolderId"]??"";
    private string Domain=>config["Zoho:Region"]=="com"?"com":"in";
    private static readonly SemaphoreSlim TokenLock=new(1,1);
    private async Task<string> Token(HttpClient http){
        await TokenLock.WaitAsync();try{
        if(cache.TryGetValue<string>("panio.zoho.token",out var saved)&&!string.IsNullOrEmpty(saved))return saved;
        var fields=new Dictionary<string,string>{{"grant_type","refresh_token"},{"client_id",config["Zoho:ClientId"]??""},{"client_secret",config["Zoho:ClientSecret"]??""},{"refresh_token",config["Zoho:RefreshToken"]??""}};
        using var response=await http.PostAsync("https://accounts.zoho."+Domain+"/oauth/v2/token",new FormUrlEncodedContent(fields));response.EnsureSuccessStatusCode();var payload=JsonNode.Parse(await response.Content.ReadAsStringAsync());var token=payload?["access_token"]?.GetValue<string>()??throw new InvalidOperationException("Missing token");var expires=int.TryParse(payload?["expires_in"]?.ToString(),out var seconds)?seconds:3600;cache.Set("panio.zoho.token",token,TimeSpan.FromSeconds(Math.Clamp(expires-60,10,3000)));return token;
        }finally{TokenLock.Release();}
    }
    private async Task<List<JsonNode>> List(HttpClient http,string token,string employee){
        var list=new List<JsonNode>();for(int start=0;start<1000;start+=100){
            using var req=new HttpRequestMessage(HttpMethod.Get,$"https://people.zoho.{Domain}/api/v3/files/list/view?file_type=0&start={start}&limit=100&file_sort_by=3&is_file_sort_desc=true&employee_file_filter_view=all&employee={employee}&folder_id={Folder}");req.Headers.TryAddWithoutValidation("Authorization","Zoho-oauthtoken "+token);
            using var res=await http.SendAsync(req);if(res.StatusCode==HttpStatusCode.Unauthorized)cache.Remove("panio.zoho.token");res.EnsureSuccessStatusCode();var root=JsonNode.Parse(await res.Content.ReadAsStringAsync());var arr=root?["data"]?["result"] as JsonArray??throw new InvalidOperationException("Unexpected Zoho response");
            foreach(var f in arr)if(f!=null&&f["shared_with_employee"]?["zoho_id"]?.ToString()==employee&&f["folder"]?["zoho_id"]?.ToString()==Folder&&f["file_extension"]?.ToString()?.ToLowerInvariant()=="pdf"&&f["is_downloadable"]?.GetValue<bool>()==true&&Digits(f["file_id"]?.ToString()))list.Add(f);
            if(arr.Count<100)break;
        }return list;
    }
    [FullySignedIn,HttpGet("payslips")]
    public async Task<IResult> Payslips([FromServices] Db db){
        var u=U(HttpContext)!;var rc=await RuleCtx(db,u);if(!rc.Permit("sal","view",u.EmpKey))return Deny(403,"Payslip access is disabled.");var id=EmployeeId(u.EmpKey);
        if(!Digits(id)||!Digits(Folder)||string.IsNullOrEmpty(config["Zoho:RefreshToken"]))return Deny(503,"Zoho payslips are not configured for your account. Contact HR.");
        try{using var http=clients.CreateClient("Zoho");var token=await Token(http);var list=await List(http,token,id!);return Results.Json(list.Select(f=>new{id=f["file_id"]!.ToString(),name=f["file_name"]?.ToString(),date=f["modified_date"]?.ToString()}));}catch{return Deny(502,"Zoho payslips are temporarily unavailable. Contact HR.");}
    }
    [FullySignedIn,HttpGet("payslips/{fileId}")]
    public async Task<IResult> DownloadPayslip([FromServices] Db db,string fileId){
        var u=U(HttpContext)!;var rc=await RuleCtx(db,u);var id=EmployeeId(u.EmpKey);if(!rc.Permit("sal","view",u.EmpKey)||!rc.Permit("sal","download",u.EmpKey))return Deny(403,"Not allowed.");
        if(!Digits(id)||!Digits(Folder)||!Digits(fileId))return Results.NotFound();
        try{using var http=clients.CreateClient("Zoho");var token=await Token(http);var list=await List(http,token,id!);if(!list.Any(f=>f["file_id"]!.ToString()==fileId))return Results.NotFound();
            using var req=new HttpRequestMessage(HttpMethod.Get,$"https://people.zoho.{Domain}/api/v3/files/download?file_id={fileId}");req.Headers.TryAddWithoutValidation("Authorization","Zoho-oauthtoken "+token);using var res=await http.SendAsync(req);if(res.StatusCode==HttpStatusCode.Unauthorized)cache.Remove("panio.zoho.token");res.EnsureSuccessStatusCode();var bytes=await res.Content.ReadAsByteArrayAsync();if(bytes.Length<5||bytes.Length>10*1024*1024||System.Text.Encoding.ASCII.GetString(bytes,0,5)!="%PDF-")return Deny(502,"Zoho did not return a valid PDF.");
            Log(db,HttpContext,"payslip.download",fileId);await db.SaveChangesAsync();Response.Headers["Cache-Control"]="no-store";return Results.File(bytes,"application/pdf","Payslip.pdf");
        }catch{return Deny(502,"Unable to download the payslip from Zoho.");}
    }
}
