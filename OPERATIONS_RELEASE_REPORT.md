# Panio — Operations revision release report

## Changes
- Explicit attendance, break sheet, punch reconciliation and People Monitoring navigation; employee dashboard controls and own profile photo with initials fallback.
- Dedicated authenticated server punch and correction endpoints; UTC timestamps, shift-date history, serializable punch transaction, duplicate/invalid transition checks, open-break closure, raw history retained, correction review, audit, scoped reads and timesheet locks. Historical data overwritten by older versions is not recoverable from this revision. Approved corrections update the timesheet and close the corresponding operational shift without rewriting raw history.
- Reconciliation compares recorded net hours and timesheet hours; supports missing punches, mismatches, open shifts and correction status. Default one-stage approval by authorized manager/HR/Super Admin. No self approval. Team lead final approval denied; full recommendation/multi-stage routing is not newly implemented.
- Five existing roles and saved permission overrides preserved; inherited defaults exposed in permission editor; retired Engagement and Training excluded from active navigation and API collections. Historical rows retained. Some dormant legacy prototype strings may remain.
- Helpdesk ticket persisted before email; configurable SMTP or Microsoft Graph notifications, status and audit. No automatic retry queue; no actual notification tested.
- Zoho People published employee-file payslip PDF listing and download, server OAuth token refresh and mapped employee/folder ownership verification. No standalone Zoho Payroll integration or live tenant test. Configure tenant, region, folder, OAuth app, mappings. Verify actual API contract. No fabricated payslips.
- Red theme, Calibri, photography, no MFA and existing five-role restriction preserved.

## Verification evidence
Node test runner: **50 passed, 0 failed** (41 prior plus 9 new), including 500 generated workforce datasets from the existing test suite. New tests include actual frontend adapter/view code running with mocked API responses (punch, break, reconciliation, helpdesk, profile and payslip actions) and source assertions. They are not real server integration tests.
JavaScript syntax, appsettings JSON and project XML parsing passed. ZIP integrity checked during packaging. Raw results: tests/operations-node-results.txt.
Browser fixture attempted five role flows; all blocked at navigation by ERR_BLOCKED_BY_ADMINISTRATOR, before UI loaded. Raw evidence: tests/operations-browser-results.txt. These are blocked tests, not application failures or passes.
.NET SDK unavailable: C# compilation, RulesSmoke including new permission assertions, SQL integration, concurrency, real OAuth/download, actual SMTP/Graph send, full functional/regression browser UAT, visual/accessibility verification not executed. No production database or credentials supplied. No claim of complete Word requirements acceptance. This is a source candidate, not a compiled or production-certified release.

## Required staging acceptance
1. Test all five roles with assigned permission overrides and direct unauthorized API requests; test own/team/cross-team and retired modules.
2. Punch in, start/end each break, punch out, duplicate/repeated actions, missed punches, overnight shift, historical records and reconciliation; compare net time and timesheet; confirm timezone policy and concurrent operations.
3. Submit correction, reject/approve with reason, verify no self/team-lead final approval, original history and audit retention, locked timesheet and employee status.
4. Confirm employee dashboard photo appears only for authorized account and initials fallback works.
5. Submit helpdesk ticket with real configured mail provider, confirm HR receipt and failure status when transport unavailable.
6. Configure Zoho People, map two employees, retrieve real published PDF, attempt cross-employee file access, confirm unconfigured/expired credentials handled.
7. Verify all remaining modules, buttons, document uploads, deletions, exports, responsive alignment and accessibility against original Word specification. Team Lead recommendation, configurable multi-stage workflows and complete original requirements acceptance remain outstanding.

See OPERATIONS_CONFIGURATION.md for configuration and deployment.
