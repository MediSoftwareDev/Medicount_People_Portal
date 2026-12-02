-- Run in PeoplePortal SQL Server database after backup. Idempotent.
SET XACT_ABORT ON;
BEGIN TRANSACTION;
IF OBJECT_ID(N'dbo.Files',N'U') IS NULL THROW 50001,'Create the original schema first.',1;
IF COL_LENGTH('dbo.Files','DeletedAt') IS NULL ALTER TABLE dbo.Files ADD DeletedAt datetime2 NULL;
IF COL_LENGTH('dbo.Files','DeletedBy') IS NULL ALTER TABLE dbo.Files ADD DeletedBy nvarchar(200) NULL;
IF COL_LENGTH('dbo.Users','PermissionSet') IS NULL ALTER TABLE dbo.Users ADD PermissionSet nvarchar(20) NULL;
COMMIT;
GO
-- Apply to the existing app database role (substitute the actual principal).
-- DENY UPDATE, DELETE ON dbo.Audit TO [PeoplePortalAppRole];
-- Do not grant the app principal db_owner or ALTER permission.
