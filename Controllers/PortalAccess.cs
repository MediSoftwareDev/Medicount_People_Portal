using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

namespace PeoplePortal;

[AttributeUsage(AttributeTargets.Method)]
public sealed class FullySignedInAttribute : Attribute, IAuthorizationFilter
{
    public void OnAuthorization(AuthorizationFilterContext context)
    {
        var settings = context.HttpContext.RequestServices.GetRequiredService<PortalSettings>();
        if (PortalControllerBase.GetStage(context.HttpContext, settings) != "ok")
            context.Result = new JsonResult(new { error = "Sign in again." }) { StatusCode = 401 };
    }
}

[AttributeUsage(AttributeTargets.Method)]
public sealed class ManageUsersAttribute(bool superAdminOnly = false) : Attribute, IAuthorizationFilter, IOrderedFilter
{
    public int Order => 1;

    public void OnAuthorization(AuthorizationFilterContext context)
    {
        if (context.Result != null) return;
        var role = (context.HttpContext.Items["u"] as User)?.Role;
        if (role != Roles.SuperAdmin && (superAdminOnly || role != Roles.HR))
            context.Result = new JsonResult(new { error = "You do not have permission to manage these accounts." }) { StatusCode = 403 };
    }
}
