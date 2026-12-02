-- Run in the PeoplePortal database on MEDI-SQL01 after 01-create-tables.sql.
-- Replace MEDICOUNT\svc-peopleportal with the Windows account the IIS application pool runs as.
CREATE LOGIN [MEDICOUNT\peopleportal] FROM WINDOWS;
GO
CREATE USER [MEDICOUNT\peopleportal] FOR LOGIN [MEDICOUNT\peopleportal];
GO
ALTER ROLE db_datareader ADD MEMBER [MEDICOUNT\peopleportal];
ALTER ROLE db_datawriter ADD MEMBER [MEDICOUNT\peopleportal];
GO
-- The audit trail is append-only for the application: it can add rows but never change or remove them.
DENY UPDATE, DELETE ON dbo.[Audit] TO [MEDICOUNT\peopleportal];
GO


USE [PeoplePortal];
GO

IF SUSER_ID(N'MEDICOUNT\svc-peopleportal') IS NULL
    CREATE LOGIN [MEDICOUNT\svc-peopleportal] FROM WINDOWS;

IF DATABASE_PRINCIPAL_ID(N'MEDICOUNT\svc-peopleportal') IS NULL
    CREATE USER [MEDICOUNT\svc-peopleportal]
        FOR LOGIN [MEDICOUNT\svc-peopleportal];

ALTER ROLE db_datareader ADD MEMBER [MEDICOUNT\svc-peopleportal];
ALTER ROLE db_datawriter ADD MEMBER [MEDICOUNT\svc-peopleportal];

DENY UPDATE, DELETE ON OBJECT::dbo.[Audit]
    TO [MEDICOUNT\svc-peopleportal];
GO