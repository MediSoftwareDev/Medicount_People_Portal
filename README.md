# Medicount People Portal — modernization development candidate

**Release status: NOT production approved.** This is a modified source tree, not a certified production release. The .NET SDK and SQL Server were unavailable and Chromium navigation was blocked by a managed browser policy in the execution environment. Build, integration, UI and security acceptance remain required.

## Architecture
The supplied ASP.NET Core MVC project remains targeted at `net10.0` (the source archive's target; not silently downgraded). MVC serves the Razor shell, API controllers perform authentication and resource-specific checks, EF Core persists SQL Server records, and browser JavaScript renders the existing modules. The new design layer is `wwwroot/modern.css`, inspired by the Massive Dynamic reference, not a copied WordPress theme. `wwwroot/monitor-core.js` contains pure monitoring queries shared by the UI and Node tests.

The existing Docs table remains the record store (including `rolePolicies`), with `Users.PermissionSet` independently assigned. The migration adds `Users.PermissionSet`, `Files.DeletedAt`, and `Files.DeletedBy`. No original employee rows or encrypted file content are deleted. A normalized relational HR/workflow migration is not part of this candidate.

## Staging setup (Windows PowerShell / Visual Studio)
1. Take an encrypted backup of the database and keep the **existing** data encryption key in your approved secret store. Never regenerate that key against existing encrypted data. Do not run the upgrade against production first.
2. Install the .NET 10 SDK/hosting bundle appropriate for the existing project and restore packages. Confirm the exact EF Core versions in the project are obtainable from your approved NuGet feed. Open `PeoplePortal.csproj` in a compatible Visual Studio version or use `dotnet` CLI.
3. SQL Server: if this is a fresh database, run `database/01-original-schema.sql` once; then run `database/02-upgrade.sql`. For an existing database run **only** `02-upgrade.sql`. Verify columns and grant least-privilege access; audit UPDATE/DELETE must be denied to the app principal. For SQLite development, `Database__AutoCreate=true` is appropriate only for a new disposable database, not an existing database upgrade.
4. Supply runtime config via environment variables or an approved secret store. The shipped `appsettings.json` intentionally contains empty credentials and DataKey. Example (replace placeholders, never commit secrets):

```powershell
$env:ConnectionStrings__PeoplePortal = '<approved staging connection string>'
$env:Portal__DataKey = '<existing base64 32-byte AES key>'
$env:Database__Provider = 'SqlServer'
$env:Database__AutoCreate = 'false'
$env:Portal__RequireHttps = 'true'
# For a NEW empty database only, generate and securely store a key with:
# dotnet run --project PeoplePortal.csproj -- gen-key

dotnet restore PeoplePortal.csproj
dotnet build PeoplePortal.csproj -c Release
dotnet run --project tests/RulesSmoke/RulesSmoke.csproj
node --test tests/monitor.test.cjs
dotnet run --project PeoplePortal.csproj --no-launch-profile
```

For a fresh database, use `dotnet run --project PeoplePortal.csproj -- create-admin <official-email> "First Last"` to bootstrap Super Admin. The bootstrap profile has minimal fields; complete it under Employees > Edit details. Existing profiles must be completed before new login creation or onboarding submission. Sign-in is email and password only; mandatory password changes still apply. Existing incomplete legacy sessions are rejected. Revoke all existing sessions during rollout and test the flow in staging. Review existing legacy Admin accounts and reassign deliberately; legacy Admin is no longer treated as HR.

5. Create a staging user in each of the five roles. Use Employees > Add employee, then Users and Security > Create login. Super Admin can configure permissions for the five supported roles; additional account roles cannot be created. The permission editor is a constrained family-based override model; explicit Allow cannot bypass record ownership or confidential-data restrictions.
6. Run the supplied smoke tests and the browser fixture (`pip install playwright`, `python tests/browser_fixture.py` on an authorized test workstation with Chromium). That fixture mocks APIs; it is not backend integration testing. Run the manual/real-server acceptance scenarios in `TEST_REPORT.md` as well.
7. After all acceptance gates pass, publish to an IIS staging folder: `dotnet publish PeoplePortal.csproj -c Release -o publish`. Configure ASP.NET Core Hosting Bundle, app pool No Managed Code, HTTPS certificate/binding, and secret injection. Do not deploy until the real-server test matrix is signed off.

## Security & operational notes
- Existing encrypted blobs and data key must be retained; original config credentials were removed from the deliverable. If credentials in the uploaded archive were live, arrange credential rotation and keep the encryption key migration separate.
- Files are soft-deleted only in draft/returned onboarding and only for tagged onboarding attachments. Legacy file contexts must be reviewed and backfilled with verified file-to-checklist links; do not invent links or mark historical documents approved.
- The browser still uses the supplied prototype-derived broad record synchronization design. The implemented guards are a starting point, not a completed security audit. Payroll, timesheets, claims, performance, surveys, request routing, document versioning, export and audit policies need further server-side state-machine and integration coverage.
- For role-change revocation, policy is loaded on each protected record request; user role/permission-set updates revoke sessions. A previously downloaded record cannot be revoked.
- No real employee data, payroll or identity files should be used in testing.

See `TEST_REPORT.md` for exact executed and blocked tests and `tests/` for the test sources/evidence.

## Red theme / password-only update
See `REVISION_REPORT.md`. Stop the old application and run `database/03-revoke-legacy-sessions.sql` during rollout. Legacy database authentication columns remain for compatibility; do not drop them. Build and complete staging acceptance before production deployment.


## Operations correction release
See `OPERATIONS_RELEASE_REPORT.md` and `OPERATIONS_CONFIGURATION.md` for the new attendance controls, reconciliation workflow, role permissions, Zoho integration and HR notifications.
