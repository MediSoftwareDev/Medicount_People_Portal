# Panio — Five-role correction

Source baseline: Panio_Where_Work_Begins_Source.zip. Exactly five assignable account roles (internal database keys): Super Admin (SuperAdmin), HR Admin / HR Manager (HR), Department Manager (Manager), Team Lead / Supervisor (TeamLead), Employee (Employee). No Director or generic Admin account role. The earlier role cloning feature is disabled because the latest request limits assignable roles to five; action permissions remain editable for the four non-Super-Admin roles. Existing custom role/permission-set policies are ignored, not automatically converted. Review previously customized access before deploying.

- Server allowlist, login and session gates, account enable gate, permissions API, account dropdowns, role matrix and prototype role button updated.
- Workspace tabs are not assignable roles; Director persona and standalone dashboard removed.
- Existing `dir` approval-stage identifier retained for historical request compatibility; UI labels it Super Admin review, and only Super Admin can handle it. This is an implementation decision, not an assertion that the requirements identify Super Admin as Director. Confirm workflow ownership before production.
- SQL script database/04-review-legacy-roles.sql lists unsupported account roles, disables those accounts, revokes their sessions and audits the change. Back up the database and review affected accounts first. Reassign and explicitly enable each approved account from Users and security. No account automatically gains privileges. Existing role labels in employee designation or historical audit data are not deleted.
- Panio photos, red theme, password-only login, database schema and other application features retained.

## Verification
Node test suite: 29/29 passed, including five new source-contract checks (not live server integration). JS syntax checks passed. .NET SDK unavailable; C# compilation, SQL execution, browser testing and five-role authorization acceptance are not verified. Source package only, not compiled IIS deployment. Run dotnet build -c Release and staging integration/UAT before deploying. Prior broader project acceptance gaps remain.
