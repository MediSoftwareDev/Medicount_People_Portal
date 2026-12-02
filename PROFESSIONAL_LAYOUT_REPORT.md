# Panio — Professional workspace revision

## Scope
Baseline: Panio_Five_Roles_Only.zip. This is a presentation-layer revision, not a backend rewrite or compiled IIS release.

- Login: form first in reading order, one Panio wordmark and tagline, corporate photo on the right; photo hidden on small phones; duplicate hero copy removed.
- Workspace: compact header, soft red active navigation, desktop sticky scrollable navigation, mobile horizontal navigation, neutral page background and consistent content spacing.
- All existing modules inherit shared rules for panels, headings, cards, forms, tables, tabs, dialogs, punch controls, and status labels.
- People Monitoring: flexible equal-width metric tiles, aligned labels and filters, locally scrollable table.
- Dashboard: restrained photographic welcome panel; removed whole-page animation in favor of finite photo reveal. Reduced-motion preference disables motion.
- Existing five-role restrictions, password-only authentication, API calls, SQL schema and migrations, and official employer letterhead retained. No new SQL migration required for this revision.

## Files
Changed: Views/Portal/Index.cshtml (new final stylesheet reference), wwwroot/pp.js (login markup only).
Added: wwwroot/professional.css, tests/professional-layout.test.cjs, this report and current test logs.
The final stylesheet is an override layer; earlier stylesheets remain for compatibility. No backend source changes.

## Verification
- Node automated tests: 32 passed, 0 failed (includes earlier role and monitoring regression checks and 500 synthetic monitoring datasets).
- JavaScript syntax: pp.js and proto.js passed.
- CSS syntax: parsed with tinycss2; no syntax errors in new stylesheet.
- Browser fixture: attempted for all five roles; all blocked before rendering with ERR_BLOCKED_BY_ADMINISTRATOR. These are environmental blocks, not successful visual tests. Raw fixture output labels them FAIL.
- .NET SDK unavailable: compilation/publishing not performed. SQL integration and full button-level manual acceptance not executed.

## Acceptance before rollout
Run the included Publish-Panio.ps1 in a compatible .NET 10 development environment. Retain existing database connection settings and encryption key. Test all five roles in staging at 1440, 1024, 768, 390 and 320px viewport widths; check header wrapping, module navigation, table scrolling, forms, dialogs, approvals, uploads, downloads, and document deletion. Confirm no horizontal page overflow or clipped controls. Run browser_fixture.py with Playwright in a permitted environment (mock API fixture only), followed by real backend integration/UAT. The appearance of every live page has not been certified.
