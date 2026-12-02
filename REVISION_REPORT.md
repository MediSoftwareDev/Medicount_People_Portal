# People Portal — red theme and password-only revision

## Changes
- Email/password sign-in, with mandatory password changes, lockout, password history, rate limiting, HTTPS/session security and backend role authorization retained. MFA/enrollment/recovery endpoints, authenticator UI and admin reset action removed; unused TOTP/QR implementation and dependency removed.
- Existing database columns and recovery table intentionally retained for compatibility; no destructive schema change required. Legacy `MfaPassed` is a completed-login compatibility marker in new sessions, not evidence of MFA. Incomplete old sessions are rejected. Run `database/03-revoke-legacy-sessions.sql` once during rollout to revoke all existing sessions.
- Crimson primary #B91C36, deep red #99182C, warm white surfaces; semantic green success and amber warning colors retained. The theme applies across all dynamic views via the shared stylesheet. Original company logo retained.
- Shared header, sidebar, page headings, cards, responsive grids, forms, tables, dialogs, mobile navigation, authentication layout, monitoring statistics and filter alignment adjusted. Wide tables scroll inside the panel. The design has not been visually certified in a browser.
- Prior role/workflow implementation is unchanged by design; previously documented outstanding features remain outstanding.

## Executed checks
- Node test suite: 12 passed (8 monitoring tests, including 500 deterministic datasets; 4 source-contract assertions). Source-contract assertions do not execute C# or browser UI.
- JavaScript parse checks for pp.js, proto.js and monitor-core.js; JSON configuration and project XML parse checks; CSS top-level parsing: passed.
- Chromium fixture attempted for all five roles: blocked by ERR_BLOCKED_BY_ADMINISTRATOR before rendering. Raw fixture output is in tests/red-browser-results.txt. No browser interaction passed or failed at the application layer.
- .NET compilation, SQL integration, authentication execution, full functional/regression/manual testing and visual checks: not executed (SDK/database unavailable; browser blocked).

## Staging acceptance before deploying
1. Build using .NET 10 SDK. Back up the database, retain the current encryption key, stop the old application, apply the earlier schema migration if not already applied, run session revocation script and deploy.
2. Verify existing accounts (including formerly MFA-enrolled accounts), new accounts, invalid credentials, lockout, temporary/expired passwords, disabled accounts, signout and expired sessions. Verify removed endpoints do not function. Confirm unauthenticated/expired-password sessions cannot access protected records.
3. Sign in with each role; visit every available module at 1440, 1024, 768 and 390px. Inspect clipping, horizontal page overflow, table scroll, form labels, dialogs, keyboard focus, navigation and button alignment. Verify all existing actions including uploads/deletes/approvals.
4. Password-only access reduces resistance to credential theft. Restrict to company network or VPN, enforce strong passwords and secure HTTPS; obtain security-owner signoff before production use. Preserve audit history and prior release backups.
