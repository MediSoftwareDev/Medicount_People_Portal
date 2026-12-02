# Historical modernization report (before red/password-only revision)

See `REVISION_REPORT.md` for current change verification. MFA-related historical requirements below are superseded.

# Medicount People Portal — engineering and acceptance report

**Development candidate • 24 November 2026**

**Release decision: HOLD / NOT READY FOR PRODUCTION.** The existing source was revised and local JavaScript tests executed. The build and end-to-end acceptance gates have not been satisfied. Do not interpret source implementation as an operational test pass.

## 1. Inputs and design decisions
- `PeoplePortal 1.zip`: original ASP.NET Core MVC source and browser prototype-derived views.
- `Medicount_People_Portal_Developer_Requirements.docx`: authoritative functional requirements (17 sections, including five core roles, action permissions, security, and acceptance criteria).
- `PeoplePortal Table Creation Query.sql`: original seven-table SQL Server schema.
- Massive Dynamic General reference: https://theme.pixflow.net/massive-dynamic/general/ (reference content inspected; original CSS interpretation, exact visual reproduction not validated).
- Microsoft resource-based authorization: https://learn.microsoft.com/aspnet/core/security/authorization/resourcebased ; OWASP .NET security guidance: https://cheatsheetseries.owasp.org/cheatsheets/DotNet_Security_Cheat_Sheet.html . These informed the review; no conformance claim is made.

Retained original .NET 10 target and Docs-based storage. Chose incremental hardening rather than a complete rewrite or destructive migration. Kept existing MVC/Razor/JS structure and added independent permission-set assignment. Used conservative default confidentiality and legacy role treatment. Department/designation/location/type values are required but are not yet enforced by configurable master tables. No confirmed business workflow approval or payroll rules were invented.

## 2. Source-level changes (not build-verified)
| Area | Changes made |
|---|---|
| Authentication | Restored MFA login, enrollment, recovery UI and server stages; password change flow; removed redundant inconsistent controller stage method. Existing session, HTTPS, rate limit, password history and encryption mechanisms retained. |
| Access control | Added Manager and TeamLead roles, recursive manager scope and direct Team Lead scope; narrowed directory, files, identity and payroll reads. Roles/permission editor and independently assigned compatible permission sets. Existing Admin family does not inherit HR privileges. |
| Employee records | Added and edited required employee master fields; validation for name, phone, email, status, date, manager role and unique profile ID/email checks; login linked to validated profile; inactive/separated updates disable linked account and revoke sessions. |
| Approvals | Validated request type, route, actor, immutable submitted details and legal step transitions; reject/return reason mandatory; no self-approval; protected confidential request types. |
| Onboarding | Added server readiness checks against staged profile, documents, education, employment, signatures, policies and actual stored file IDs; final approval requires verified required files. |
| Documents | File ID linked to onboarding checklist; ownership and status checks; DOCX archive structure validation; soft-delete draft attachment with audit, retained encrypted bytes, list/download exclusion. |
| People monitoring | Responsive status tiles, text/status filters, reset, aligned table, empty states, numeric alignment. Status refers to recorded punches, not screen surveillance. |
| Theme & accessibility | Original indigo/slate light theme, gradient actions, higher contrast, focus indicators, skip link, reduced-motion support, responsive monitoring controls and tables. Not a verified exact Pixflow match or WCAG certification. |
| Database & configuration | Added idempotent SQL migration; retained original tables and AES key compatibility; removed embedded credentials and local .user files; fixed commented launchSettings JSON and removed direct mismatched EF Core Abstractions reference. |

## 3. Executed tests and evidence
| Test | Result | Evidence / limitation |
|---|---|---|
| Monitor classification, counts, combined filters, search by name/ID/title, empty and unknown data, immutability | PASS | 7 individual Node tests. Actual shared UI query module. |
| Generative monitor filter invariants | PASS | 1 Node test over 500 deterministic synthetic datasets. |
| JS syntax | PASS | `node --check` for pp.js, proto.js, monitor-core.js. Does not prove every button works. |
| Configuration and project syntax | PASS | Four JSON configurations, application and smoke-test project XML parsed. |
| Source archive inspection | PASS | Original archive extracted; change list provided; original SQL schema retained. |
| Chromium five-role fixture | BLOCKED | 0 passed, 5 navigation failures; `net::ERR_BLOCKED_BY_ADMINISTRATOR`. The environment has an enforced URL blocklist. No UI screenshots or functional browser passes claimed. |
| .NET restore/build and C# smoke checks | NOT RUN | No .NET SDK executable available. Smoke test project included but not compiled or executed. |
| SQL migration, real API, IIS and production integration | NOT RUN | No staging SQL Server/IIS/authorized test credentials. |
| Manual button, document, role, accessibility and regression acceptance | NOT RUN | Requires running portal with test accounts. |

Evidence: `tests/node-results.txt`, `tests/results.json` (blocked browser attempt), `tests/source-changes.json`. Re-run after every further change. The Node result is not a count of portal end-to-end features.

## 4. Traceability against the Word requirements
| Requirement | Candidate implementation | Remaining release gate |
|---|---|---|
| 1–5: configurable access and matrix | Partial — separate family/role/permission set, role editor, hierarchy, collection actions and confidential restrictions | Verify all actions including special controllers, search, reporting/export; implement independent permission grants consistently across every module. |
| 2: employee master | Partial — required fields, create/edit UI, uniqueness checks, login association | Configurable controlled masters, DB-level uniqueness for business employee ID, migration/backfill of legacy records, status consistency. |
| 6: Super Admin | Partial — create and assign role/permission set, account operations, config, audit view | Verify role cloning, permission propagation and concurrent updates; full admin master CRUD and immutable audit storage permissions. |
| 7–8: HR, Manager, Team Lead | Partial — hierarchical scopes, HR document review restrictions, explicit payroll access | Team Lead recommendation stage, named approver assignment, limited BGV status projection, special admin permission grants. |
| 9–10: employee self-service/documents | Partial — linked uploads, draft removal, verification guard, onboarding gate | Education/employment attachment link and validation, complete replacement versions/reviewer history, expired documents, document malware scanning, actual NDA/policy content and e-signature evidence. |
| 11: approval workflow | Partial — constrained route/transition checks and reasons | Implement full draft, returned resubmission UX, explicit recommendation and stage assignment, server-side downstream effects and idempotency; secure all non-request state changes. |
| 12: audit/security | Partial — existing auth and audit, new permission/file events, encrypted employee records | Immutable audit role enforcement, complete old/new event history (legacy audit detail limit), comprehensive API authorization and sensitive-access auditing, independent security assessment. |
| 13–15: tests and acceptance | Blocked — runnable Node tests and C# smoke test source | Real five-role functional, regression, generative security tests, every visible interaction, manual accessibility and acceptance signoff. |
| 16: suggested data model | Partial — existing JSON Docs store and added columns | Normalize Employees, Roles, Permissions, UserRoles, Requests, ApprovalSteps, EmployeeDocuments and requirements if leadership requires this architecture. |
| 17: P0/P1/P2 | In progress | P0 build/authorization verification and P1 document/workflow acceptance must precede P2 completion. |

## 5. Required real-server manual and regression acceptance matrix
Run with synthetic users, two unrelated reporting hierarchies, dedicated QA database and seeded documents. Record date, build SHA, test account, actual result, evidence and reviewer. **All below are NOT RUN.**

| ID | Test action | Expected result |
|---|---|---|
| AU-01 | Valid/invalid login, expired password, MFA enroll/code/recovery, lockout, signout | Correct flow and errors; MFA mandatory, recovery code one-time, expired sessions denied. |
| AU-02 | Change role and permission set while target signed in | Old session revoked; next login sees correct modules and server data. |
| AU-03 | Disable/enable employee; try disabled login/old session | Disabled login/session blocked; audit history preserved. |
| RB-01 | SA creates/clones role, sets view/create/edit/delete/submit/approve/reject/return/download/export/configure permissions | Changes persist; scope ceiling holds; test each operation directly through API. |
| RB-02 | HR with no payroll grant requests another user's salary and payroll actions | Denied; authorized HR grant works; revoke and retry. |
| RB-03 | Manager sees direct and indirect reports, Team Lead assigned team | Unrelated records denied through UI and raw HTTP; no confidential files/payroll. |
| RB-04 | Employee changes IDs in API, files, search, export, sync | No horizontal escalation or disclosure. |
| EM-01 | Add profile using required fields, invalid dates, duplicates, invalid manager | Clear errors; no duplicate; validate concurrent creation, rollback and fresh reload. |
| EM-02 | Edit existing employee profile, status, manager, create login | Correct persistence, hierarchy and access changes; audit records. |
| OB-01 | Education/previous employment add/edit/delete, mandatory fields and signatures | Correct records, attachment linkage and no premature submission. |
| OB-02 | Upload valid PDF/JPG/PNG/DOCX, bad extension, oversized, fake MIME, malformed archive | Valid stored and encrypted; invalid rejected; checklist references exact stored file. |
| OB-03 | Delete draft onboarding attachment; attempt approved/foreign delete | Draft soft-deleted; protected/foreign files denied, history retained. |
| OB-04 | Replace rejected/expired document, HR approve/reject/return | Versions, reason, reviewer and timestamp recorded; unauthorized status change denied. |
| OB-05 | Submit incomplete onboarding, then valid; approve before/after verification | Incomplete rejected; final approval only when all required files verified. |
| AP-01 | Leave/WFH/claims routes, manager approvals, team lead recommendations, HR and Director review | Assigned stage only, no self-approval, mandatory reject/return reason, downstream action exactly once. |
| AT-01 | Punch in/out, all break types, cross-midnight, reload, timesheet correction | Correct timestamps, net work time, break totals, no double punches, proper approval. |
| AT-02 | Monitor search/status tile/select/reset, empty team, large dataset, small screen | Stable alignment, correct totals, no horizontal page overflow; table scroll accessible. |
| PY-01 | Payroll self view, HR authorized release, manager/lead direct API attack | Correct real payroll only; no unauthorized access. |
| P2-01 | Assets, shifts, training, engagement, claims, performance, offboarding, policy/letters | Each visible button works or is intentionally disabled; all data stored and scoped. |
| RP-01 | Reports, download/export and search with each role | Scoped results only, no confidential fields, correct file exports and totals. |
| AX-01 | Keyboard navigation, focus, dialogs, labels, zoom, contrast, screen reader, touch | Meet agreed WCAG 2.2 AA criteria; verify with automated scanner and manual testing. |
| SE-01 | CSRF, injection, XSS, broken access control, concurrency, rollback, malware scan | No privilege escalation, validation bypass, partial commits or secret disclosure. |
| DB-01 | Backup, migrate, run app against copy of existing SQL database, verify encrypted records | Old data intact, migration repeatable, file visibility/audit correct, rollback plan verified. |

## 6. Release blockers and decisions
This package does not satisfy the Word document's Definition of Done. The existing application still has prototype-derived data/defaults and a broad JSON synchronization API. The code needs compilation, dedicated backend tests, and full UAT before deployment. Important unfinished work: controlled master configuration, full per-action permission enforcement across every route and button, recommendations, explicit workflow assignments, complete server-owned downstream payroll/leave/attendance state machines, immutable full audit history, secure reporting/export, and complete replacement/retention policies. Existing verified checklist rows without new file IDs require an approved migration procedure. Do not automatically treat them as verified or invent file associations. No external license or commercial theme assets have been copied. Exact visual match and accessibility conformance have not been verified.
