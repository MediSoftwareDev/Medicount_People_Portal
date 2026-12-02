-- SQL Server: review unsupported accounts; no automatic role assignment.
-- Run in the existing PeoplePortal database after backup.
SET XACT_ABORT ON;
BEGIN TRANSACTION;
SELECT Id, Email, EmpKey, Role, Disabled FROM dbo.Users
WHERE Role COLLATE Latin1_General_100_BIN2 NOT IN ('Employee','HR','Manager','TeamLead','SuperAdmin');
INSERT dbo.Audit (At,UserId,Email,EmpKey,Ip,Action,Target,Detail)
SELECT SYSUTCDATETIME(),NULL,'system',EmpKey,'','role.legacy.block',Email,CONCAT('Unsupported role retained for review: ',Role,'; active sessions revoked; account disabled.')
FROM dbo.Users WHERE Disabled=0 AND Role COLLATE Latin1_General_100_BIN2 NOT IN ('Employee','HR','Manager','TeamLead','SuperAdmin');
UPDATE s SET Revoked=1 FROM dbo.Sessions s JOIN dbo.Users u ON u.Id=s.UserId
WHERE u.Role COLLATE Latin1_General_100_BIN2 NOT IN ('Employee','HR','Manager','TeamLead','SuperAdmin') AND s.Revoked=0;
UPDATE dbo.Users SET Disabled=1 WHERE Role COLLATE Latin1_General_100_BIN2 NOT IN ('Employee','HR','Manager','TeamLead','SuperAdmin');
COMMIT TRANSACTION;
-- Super Admin must assign each affected account a supported role, then enable it explicitly.
