using System.Net.Mail;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
namespace PeoplePortal;
public static class EmployeeValidation
{
    public static string? Validate(JsonNode value)
    {
        string Field(string k) => value[k]?.GetValue<string>()?.Trim() ?? "";
        if (!Regex.IsMatch(Field("id"), "^[A-Za-z0-9_-]{2,40}$")) return "Enter a valid unique employee ID.";
        var name = Regex.Replace(Field("name"), @"\s+", " ");
        if (name.Length > 120 || name.Split(' ', StringSplitOptions.RemoveEmptyEntries).Length < 2) return "Enter first and last name.";
        var email = Field("email").ToLowerInvariant();
        if (email.Length > 200 || !MailAddress.TryCreate(email, out var address) || address.Address != email) return "Enter a valid official email.";
        if (!Regex.IsMatch(Field("countryCode"), @"^\+[1-9][0-9]{0,3}$") || !Regex.IsMatch(Field("phone"), @"^[0-9]{6,14}$") || Field("countryCode").Length - 1 + Field("phone").Length > 15) return "Enter a valid country code and phone number.";
        if (new[]{"title", "department", "mgr", "employeeType", "workLocation"}.Any(k => string.IsNullOrWhiteSpace(Field(k)) || Field(k).Length > 120)) return "Designation, department, manager, employee type and work location are required.";
        if (!DateOnly.TryParseExact(Field("doj"), "yyyy-MM-dd", out _)) return "Enter a valid joining date.";
        if (Field("employmentStatus") is not ("Active" or "Inactive" or "On Notice" or "Separated")) return "Choose an employment status.";
        value["name"] = name; value["email"] = email;
        return null;
    }
}
