using Microsoft.AspNetCore.Mvc;
namespace PeoplePortal;
public sealed class PortalController : Controller
{
    [HttpGet("/")]
    [HttpGet("/index.html")]
    public IActionResult Index() => View();
}
