# Panio — Employee photo, Calibri and training removal

Based on Panio Final Professional Source. The profile now displays the latest dedicated profile photo, or an existing image attachment uploaded as the passport-size onboarding photograph. If neither is available or rendering fails, initials are shown. Employees can upload or replace their own picture; HR/administration can upload for selected employees, subject to existing server document permissions. JPEG/PNG up to 5 MB. The authenticated inline image endpoint checks document view and download authorization, excludes deleted records, limits context and MIME type, prevents caching and audits successful reads. Images remain encrypted in existing Files storage. Replacement retains previous file history. No schema migration needed for this revision (prior migrations still required if not applied).

Calibri is primary for portal UI; Carlito, Segoe UI and Arial are fallbacks if unavailable on the viewing device. No proprietary font distributed.

Training navigation, views, dashboard metrics, reports, onboarding steps, course/quiz actions and synchronization collections were removed. The backend Rules map no longer exposes train/courses; historical records are retained in SQL, not erased. Historical user-authored announcements or audit events may still mention training. Onboarding tracker now has five steps. Compliance training, if required, must be tracked separately.

Five roles, no MFA, red theme and existing photographic assets retained. Existing non-training business logic was not intentionally changed.

## Testing
Node test output: tests/profile-revision-results.txt. 41 source and logic checks passed, including four new revision checks. JavaScript syntax passed. The revised photography test no longer expects decorative stock photos on profile or training pages. Tests are not live browser or SQL integration tests. .NET SDK unavailable here; compilation, actual upload/display, cross-account authorization, replacement persistence and full visual regression require staging testing. No precompiled IIS binaries supplied.

## Deploy
Extract, retain existing connection string and encryption key, run Publish-Panio.ps1 with .NET 10 SDK. Verify own profile upload, replacement, HR profile selection, denied cross-account image requests, initials fallback, and absence of Training in all five roles. Confirm Calibri is installed on client devices. 
