# Medicount Inaivo — visual identity release

Base: Panio_Operations_Source.zip. Brand display name: Medicount Inaivo. Tagline: Together, forward. “Graphics Prompt Pack” is treated as the design-document title, not the product name.

## Changes
- Replaced decorative photography with 14 original scalable 16:9 SVG illustrations and a square logo mark. Official Medicount letterhead and authenticated employee profile photos retained.
- Rebranded login, navigation, browser title, footer, HR notification wording and publishing script. Internal legacy CSS names remain for compatibility.
- White base, green #96C93D and teal #009490 accents; darker teal #006E6B for white-text controls. Error and warning colors remain semantic. Calibri retained.
- Desktop login art left, form right; responsive layout stacks on small screens and hides decorative artwork on very narrow screens. Module artwork, punch state artwork, empty table and startup loading artwork, returned status artwork, and profile decorative asset wired into the existing views. Animations are short reveals, not continuous animated films; reduced-motion CSS included.
- No changes to database schema, role engine, attendance logic, employee photo backend, Zoho authentication/mappings, or helpdesk delivery configuration. Integration controller change limited to visible email wording; internal cache identifiers unchanged.

## Evidence
- 31/31 active Node tests passed: existing monitoring, role, profile/training and operations tests plus five branding checks. Operations tests use mocked APIs and source assertions, not live backend execution. Historical design tests for removed red/photo assets archived separately, not counted as passes.
- Both application JavaScript files passed node --check.
- All 15 SVGs parsed and rendered using CairoSVG; custom CSS top-level parsing passed. This does not certify WCAG compliance or actual page layout.
- Browser fixture attempted for all five roles: 0 passes, 5 blocked at navigation by ERR_BLOCKED_BY_ADMINISTRATOR. No browser interaction or live alignment verified.
- .NET SDK unavailable; no C# build or IIS publish run. SQL Server, live Zoho and email tests not executed. Prior operations limitations still apply, including external configuration and full acceptance testing.

## Deploy
Back up existing application and database. Retain current secrets, encryption key, role mappings and integration settings. Run `./Publish-Inaivo.ps1` with the .NET 10 SDK on the build workstation. Test all roles and attendance, document/photo, payslip and helpdesk flows before production. No new database migration for this branding revision. This is source, not a precompiled deployment.
