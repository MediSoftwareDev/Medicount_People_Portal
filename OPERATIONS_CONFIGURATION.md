# Inaivo operations configuration and deployment

## Deploy to staging
Retain the existing SQL Server connection string and Portal:DataKey. Back up the database. Apply any outstanding earlier database scripts after review; this revision uses existing Docs/Files/Audit storage and needs no new schema migration. Existing role assignments and saved permission overrides are retained. Run with .NET 10 SDK:

```powershell
dotnet restore
dotnet build -c Release
dotnet run --project tests/RulesSmoke/RulesSmoke.csproj
node --test tests/*.test.cjs
.\Publish-Inaivo.ps1
```

## Zoho payslips
Implementation targets published PDF payslips in the Zoho People employee-files folder, not a standalone Zoho Payroll API. Configure on server only using IIS environment variables or an approved secret store. Verify organization region and actual API paths and response format against your tenant before release.

- `Zoho__Region=in` (or `com` for US data center)
- `Zoho__ClientId`, `Zoho__ClientSecret`, `Zoho__RefreshToken`: authorized OAuth app and refresh token, scope `ZOHOPEOPLE.files.ALL`.
- `Zoho__PayslipFolderId`: actual payslip folder ID.
- `Zoho__EmployeeMap__U0001`: example key only; replace U0001 with actual Inaivo employee key and value with matching Zoho employee ID. Use unique mappings.

Employees may list/download only PDFs shared with their mapped employee ID in the configured folder. The server refreshes the token; it is not sent to browsers. Verify with two real test accounts and attempt cross-employee file-ID downloads. Do not put secrets into source, reports or chat. If payroll is not published into Zoho People, confirm supported Zoho Payroll API or export mechanism before enabling this module.

Documentation: https://www.zoho.com/people/api/overview.html ; https://www.zoho.com/people/api/v3/files/list-files.html (consult current Zoho People v3 files documentation for tenant-specific URLs).

## Helpdesk notifications
Default recipient inherited from existing portal: `hr_ind@medicount.com`. Confirm with HR. Set `Helpdesk__To` to approved recipient.

SMTP: set `Helpdesk__Transport=Smtp`, `Helpdesk__Smtp__Host`, `Helpdesk__Smtp__Port`, `Helpdesk__Smtp__From`, `Helpdesk__Smtp__Username`, `Helpdesk__Smtp__Password`. Use approved TLS relay and credentials. Alternatively set `Helpdesk__Transport=Graph`, `Helpdesk__Graph__TenantId`, `Helpdesk__Graph__ClientId`, `Helpdesk__Graph__ClientSecret`, `Helpdesk__Graph__From`; grant approved app-only Mail.Send access and restrict it to the designated sender mailbox. No real email was sent during development. Ticket persists even when sending fails; notification status is recorded; no automatic retry queue. Sent means provider accepted, not mailbox delivery. Email contains ticket reference and sign-in prompt only.

## Attendance and permissions
Check Portal:TimeZone (existing America/New_York default) matches the attendance business-day policy. Punch instants are server UTC; shift date uses configured zone; correction inputs are device-local. Test overnight shift and daylight-saving cases in staging. No location is inferred. Old overwritten records cannot be reconstructed. Correction review defaults to an authorized department manager in scope, HR or Super Admin, one final approval; team leads cannot finalize or approve their own requests. Confirm workflow and permission overrides in staging. No live role assignments were changed by development.
