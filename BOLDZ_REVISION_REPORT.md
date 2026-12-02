# Medicount People Portal — Editorial Red Edition

## Scope
Visual revision of `Medicount_PeoplePortal_Latest.zip`, inspired by the publicly accessible Boldz demo (https://wpriverthemes.com/boldz/?storefront=envato-elements). The reference was reviewed as web page content; live animations and pixel-level reference styling were not verified. This is an original ASP.NET Core MVC interpretation, not an installation or copy of the commercial WordPress theme. Red branding, password-only authentication, and existing business rules remain unchanged.

## Changes
- `wwwroot/boldz.css`: new final cascade with ivory and charcoal surfaces, accessible dark red primary controls, editorial typography, consistent gutters, compact aligned cards, responsive navigation, monitoring KPI tiles, shared form/table/dialog layouts, print and reduced-motion rules.
- `Views/Portal/Index.cshtml`: loads the new local stylesheet after existing styles.
- `wwwroot/proto.js`: adds a short editorial label to the existing dashboard hero markup only; no event handler or business logic changed.
- `wwwroot/graphics/connected-people.svg`: original geometric workforce illustration with finite path and reveal animations, reduced-motion fallback. Previous graphic retained as `connected-people-legacy.svg`.
- `tests/boldz-revision.test.cjs`: four new source-level presentation checks.

## Executed evidence
- Node test suite: 20 passed, 0 failed (includes prior generative workforce test over 500 datasets and four new source-level tests). See `tests/boldz-node-results.txt`.
- JavaScript syntax: passed for pp.js and proto.js.
- CSS parser and declaration validation: passed; not equivalent to rendered layout validation.
- SVG XML parsing and static rasterization: passed.
- Byte comparison against input: 25 C# / SQL / project / primary appsettings files unchanged; only three original files changed (Razor view, proto.js, graphic). New stylesheet, graphic backup and evidence added. Existing mock browser results JSON was not overwritten because navigation never passed.
- Browser fixture: 0 passes, five blocked role flows. Chromium returned `ERR_BLOCKED_BY_ADMINISTRATOR` at localhost. The fixture's exit status was zero but its result records show five failed-to-start flows. See `tests/boldz-browser-results.txt`.
- .NET compilation and SQL integration: not executed (SDK and database unavailable). No new database migration introduced.

## Acceptance remaining
Run the Visual Studio build and staging environment with all five roles. Check desktop, tablet and mobile widths, navigation, long employee names, tables, input controls, dialogs, login, keyboard focus, reduced motion, and print layouts. Execute the previous full functional/UAT checklist including document upload/delete, approval actions, permission enforcement and secure downloads. No claim of complete alignment or production readiness is made until those tests pass. Prior backend limitations remain unchanged.
