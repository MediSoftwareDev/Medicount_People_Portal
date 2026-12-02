# Medicount People Portal — security summary

Prepared by Akil Rengasamy · November 13, 2026, 5:50 PM EST · Medicount Management Private Limited

## Controls built in

| Area | What the portal does | SOC 2 report reference |
|---|---|---|
| Sign-in | Individual accounts; email + password + authenticator-app code at every sign-in, for every user | CC6.1 (MFA) |
| Passwords | Minimum 12 characters with upper, lower, number, symbol; 90-day expiry; last 5 not reusable; temporary passwords must be changed at first sign-in; stored as PBKDF2-HMAC-SHA512 hashes (210,000 rounds) | CC6.1 (exceeds the 8-character policy) |
| Lockout | Account locks for 30 minutes after 5 wrong passwords or codes; super admin can unlock | CC6.1 |
| Sessions | Random 256-bit token in an HttpOnly, Secure, SameSite=Strict cookie; only its hash is stored; 30-minute idle timeout; 12-hour maximum; password or authenticator reset signs the user out everywhere | CC6.1 |
| Roles | Employee, Supervisor (derived from reporting line), HR, Director, SuperAdmin. Every read and write is checked on the server against the role and the record's owner | CC6.1, CC6.3 |
| Approvals | Only the approver for the current stage can decide a request; nobody can approve their own; the route must match Administration → Approval routing | CC6.3 |
| Encryption in transit | HTTPS required, HSTS, TLS version set in IIS | CC6.7 |
| Encryption at rest | AES-256-GCM in the application for every employee-level record, every uploaded file and every authenticator secret; TDE recommended on top | CC6.7 |
| Audit trail | Sign-ins, failures, lockouts, every record write, every denied write, every file upload and download, every user-administration action, with user, time and IP address. Append-only for the application account | CC7.2 |
| Browser protections | Content-Security-Policy (no inline or third-party scripts), no framing, nosniff, no-referrer, CSRF header + origin check on every write, rate limit on sign-in | CC6.6 |
| Files | PDF, JPG, PNG, DOCX only; 10 MB limit; content checked against the file type; stored encrypted in the database; download permission checked and logged | CC6.1 |
| Super admin | Sees and can do everything, manages logins, cannot remove the last super admin | CC6.2, CC6.3 |

## Tested

78 automated checks and a crawl of 338 screen states pass against SQL Server 2025 (see `source/tests`): sign-in and MFA flows, lockout, replayed codes, role separation for employee, supervisor, HR and super admin, request approval rules, concurrent-edit conflicts, file permissions, CSRF, and the audit trail.

## Known limits of release candidate 1

1. **Business rules run in the browser for trusted roles.** The server decides who may read or write each record and enforces the approval rules. Calculations such as deducting leave on approval or building a payroll run are done by the approver's browser and then saved. A supervisor or HR user cannot touch records outside their permission, but the arithmetic is not re-checked by the server. Moving these calculations to the server is the main hardening item for the next release.
2. **Not yet installed on Medicount servers.** IIS, Windows authentication to MEDI-SQL01 and the production certificate have not been exercised.
3. **No email.** Temporary passwords are handed over by the super admin; there are no notification emails.
4. **No door-access integration.** Office hours on a timesheet come from the portal's own punch-in and punch-out, not from the building's access system.
5. **Payroll is indicative.** Payslip figures are a simple gross, loss-of-pay and PF calculation. They are not a substitute for the payroll provider's statutory calculation.
6. **Starter content.** Policies, courses, holidays and document lists shipped as placeholders must be replaced by HR.
7. **No independent security test yet.** A penetration test or vulnerability scan should be run on staging before go-live.
8. **Privacy notice is a draft**, pending legal review (DPDP Act).
