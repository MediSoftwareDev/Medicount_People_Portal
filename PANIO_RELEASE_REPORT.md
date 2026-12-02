# Panio: Where work begins. — Photographic edition

Base: Medicount_PeoplePortal_Editorial_Red.zip. This is a complete source release, not a precompiled IIS deployment.

## Changes
- Product wordmark, tagline, page titles, login and application header/footer updated to Panio.
- Locally hosted WebP photograph cropped from the AI-generated approved design concept. The picture contains no fake dashboard figures, embedded buttons or navigation. The generated subject is illustrative, not an actual Medicount employee. The same photo is used in the login and employee dashboard.
- Original red palette, responsive layout, finite photo reveal and reduced-motion fallback. No external image services or new dependencies.
- Medicount legal employer name and existing document letterhead preserved; the original header logo is now a separate local file for letter previews. Internal project name, configuration, database schema and authentication are unchanged.
- Existing password-only login and role rules retained. No new migration for this presentation change. Existing database upgrade scripts remain for installations that have not previously applied them.

## Verification
- Node test run: 24/24 passed (20 inherited checks, including 500 synthetic monitoring datasets, and 4 new branding/asset/motion/letterhead source checks). See tests/panio-node-results.txt.
- JavaScript syntax checks: pp.js and proto.js passed.
- WebP decoding verified; crop visually inspected.
- 26 backend, configuration, project and SQL files byte-identical to the base archive.
- Browser fixture attempted: local navigation blocked by Chromium administrator policy (ERR_BLOCKED_BY_ADMINISTRATOR). The fixture logs failures caused by this blocker, not verified application failures. See tests/panio-browser-results.txt. Live appearance, animation, all page alignment and interactions remain unverified.
- .NET SDK not installed; compilation, publishing, SQL integration and full regression/UAT not executed. Inherited functional gaps remain as described in earlier reports.

## Build on Windows
Install the .NET 10 SDK and appropriate IIS hosting bundle. Back up the existing database and configuration; retain the existing connection string and Portal:DataKey. From the PeoplePortal project directory run `dotnet restore`, `dotnet build -c Release`, then `dotnet publish -c Release -o ../Panio-IIS-Publish`. Alternatively run `Publish-Panio.ps1` in PowerShell. Test the published site in staging before production. No SQL change is required solely for this release.
