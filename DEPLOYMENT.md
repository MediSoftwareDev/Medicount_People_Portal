# Medicount People Portal — deployment guide (IIS + SQL Server)

Prepared by Akil Rengasamy · November 13, 2026, 5:50 PM EST · Medicount Management Private Limited

This package is release candidate 1 of the live portal. It has been tested end to end against SQL Server 2025 on a test machine, not yet on Medicount's servers. Treat the first install as a staging install.

## What is in the package

| Item | What it is |
|---|---|
| `app/` | The published application for Windows x64 (ASP.NET Core 10, runs inside IIS) |
| `01-create-tables.sql` | Creates the seven tables in the PeoplePortal database |
| `02-permissions.sql` | Gives the application account its database rights; makes the audit table append-only |
| `source/` | Full source code, the client build script and the automated tests |
| `SECURITY.md` | The security controls, how they map to the SOC 2 report, and the known limits |

## 1. Prerequisites (Velecor)

1. Windows Server with IIS, and the **ASP.NET Core 10 Hosting Bundle** (x64) installed.
2. A TLS certificate for the portal's host name. HTTPS only, TLS 1.2 or later.
3. Network path from the web server to **MEDI-SQL01** on the SQL port.
4. A Windows service account (or group-managed service account) for the application pool, for example `MEDICOUNT\svc-peopleportal`.
5. Decide who can reach the site. Recommended: internal network and VPN only, not the open internet.

## 2. Database on MEDI-SQL01

1. Create an empty database named `PeoplePortal`.
2. Run `01-create-tables.sql` in that database.
3. Edit the account name in `02-permissions.sql`, then run it.
4. Turn on Transparent Data Encryption for the database if the edition supports it, and add the database to the normal backup schedule (full and log).

## 3. Web site

1. Copy the `app` folder to the web server, for example `D:\Sites\PeoplePortal`.
2. In IIS create an application pool: .NET CLR version **No Managed Code**, identity = the service account.
3. Create the site pointing at that folder, with an **HTTPS binding only** for the portal host name.
4. Give the service account Read access to the folder. No write access is needed.

## 4. Configuration

Edit `app\appsettings.Production.json`:

1. `AllowedHosts`: the portal's real host name.
2. `ConnectionStrings:PeoplePortal`: already points at MEDI-SQL01 with Windows authentication. If the web server does not trust MEDI-SQL01's certificate the site will fail to connect; install the certificate chain on the web server (preferred) or set `TrustServerCertificate=true`.
3. `Portal:DataKey`: open a command prompt in the app folder and run `PeoplePortal.exe gen-key`. Paste the result here.

**The data key encrypts employee records, uploaded files and authenticator secrets. Store a copy in the password vault. If it is lost, that data cannot be recovered; if it leaks, rotate it.** Restrict the file's permissions to administrators and the service account. The key can instead be supplied as the environment variable `Portal__DataKey` on the application pool.

Optional settings under `Portal` (defaults shown): `PasswordMinLength` 12, `PasswordMaxAgeDays` 90, `PasswordHistory` 5, `LockoutAfter` 5, `LockoutMinutes` 30, `IdleTimeoutMinutes` 30, `SessionMaxHours` 12.

## 5. First super admin

In a command prompt in the app folder, as an account that can reach the database:

```
set ASPNETCORE_ENVIRONMENT=Production
PeoplePortal.exe create-admin akil@yourdomain "Akil Rengasamy"
```

It prints a temporary password once. Browse to the site, sign in, choose a new password, and scan the QR code with Microsoft Authenticator or Google Authenticator. Save the ten recovery codes.

## 6. Loading people

1. **Employees → Add employee** for each person (name, designation, reporting manager, joining date).
2. **Users and security → Create a login** for each employee, choosing the role: Employee, HR, Director or SuperAdmin. Hand over the temporary password directly.
3. Anyone set as another employee's reporting manager gets the Supervisor view automatically.
4. **Leave → Leave balances (HR)** to set each person's balances.

## 7. Before real staff use it

- Replace the starter content in **Administration** and **Policies / Training**: holiday calendar, policy list, training courses, mandatory document list, approval routing. The starter values are placeholders from the prototype.
- Confirm the four management decisions from the review (Director approvals, letterhead, document lists, mandatory rules).
- Run a vulnerability scan or penetration test against the staging site.
- Record the deployment on a change request form, as control CC8.1 requires.
- Tell the SOC 2 auditor that the portal now sits inside the audited environment.
- Take legal advice on holding Chennai employee data in the US data centre (DPDP Act).

## 8. Updating later

Stop the site (or drop an `app_offline.htm` file in the folder), replace the files in `app` except `appsettings.Production.json`, start the site. Database changes, if any, ship as a numbered SQL script.

## 9. Health check

`https://<host>/healthz` returns `ok` when the site can reach the database.
