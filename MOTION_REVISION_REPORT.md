# People Portal — red motion design revision

Base: PeoplePortal_Red_NoMFA.zip. Reference: https://dribbble.com/shots/27826516-AI-Agency-Website-Hero-Animation-Antimattr (published palette and description). The animation video itself was not inspected frame by frame. The design is an original adaptation, not a reproduction of the artwork.

## Changes
- Added `wwwroot/motion.css` after the existing styles, using signature red #E10906, deep red #AC0705, near-black and warm white. Functional primary buttons use deep red for contrast.
- Added original locally served `wwwroot/graphics/connected-people.svg` featuring abstract employee cards, a connection path and a finite moving highlight. No new third-party requests, JS library or backend dependencies.
- Added a two-column illustrated login/password screen with responsive stacking and kept existing auth forms and handlers unchanged.
- Replaced dashboard chevrons with the new graphic, using a grid for headline, image and existing statistics. Added route-entry motion and gentle visual feedback. Same-route redraws do not trigger page entry motion.
- Improved monitoring card/header treatment, shared navigation, cards and focus styling. Existing tables remain horizontally scrollable where needed; mobile and print styles included.
- Decorative artwork uses empty alt text; reduced-motion media queries disable the new animation. No permission changes, no MFA restoration, no new schema or migration. Existing backend, SQL and app configuration verified byte-identical to base.

## Verification
- Node test suite: 16/16 passed (includes 12 prior tests and 4 new source contracts; existing generative monitor test covers 500 synthetic datasets).
- JavaScript syntax: passed for modified scripts.
- CSS parser, SVG XML parser and static rasterization: passed.
- Backend/config/SQL byte comparison: passed.
- Browser fixture attempted for five roles; blocked before page load by Chromium policy (`ERR_BLOCKED_BY_ADMINISTRATOR`). These are blocked, not functional failures or passes. Live appearance, animation, keyboard interactions and all module-specific layouts remain unverified.
- .NET build and SQL integration not run. Earlier outstanding backend/workflow acceptance items remain unchanged.

## Staging checks
Use desktop (1440px and 1024px), tablet (768px), mobile (390px and 320px); check login/password error, dashboard, attendance/monitoring, employee forms, tables, dialogs, scroll behavior, focus, red button contrast and reduced motion. Test each role, all uploads/deletes and approvals against the existing acceptance matrix. Existing SQL schema and data key are unchanged; no new migration for this visual revision. Publish the complete project and keep graphics/ and motion.css under wwwroot.
