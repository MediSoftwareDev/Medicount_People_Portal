    CREATE TABLE [Audit] (
        [Id] bigint NOT NULL IDENTITY,
        [At] datetime2 NOT NULL,
        [UserId] int NULL,
        [Email] nvarchar(200) NOT NULL,
        [EmpKey] nvarchar(20) NOT NULL,
        [Ip] nvarchar(64) NOT NULL,
        [Action] nvarchar(60) NOT NULL,
        [Target] nvarchar(200) NOT NULL,
        [Detail] nvarchar(2000) NOT NULL,
        CONSTRAINT [PK_Audit] PRIMARY KEY ([Id])
    );
    GO


    CREATE TABLE [Docs] (
        [Id] int NOT NULL IDENTITY,
        [Collection] nvarchar(40) NOT NULL,
        [Key] nvarchar(120) NOT NULL,
        [OwnerKey] nvarchar(20) NULL,
        [Json] nvarchar(max) NOT NULL,
        [Version] int NOT NULL,
        [UpdatedAt] datetime2 NOT NULL,
        [UpdatedBy] nvarchar(200) NOT NULL,
        CONSTRAINT [PK_Docs] PRIMARY KEY ([Id])
    );
    GO


    CREATE TABLE [Files] (
        [Id] uniqueidentifier NOT NULL,
        [EmpKey] nvarchar(20) NOT NULL,
        [Name] nvarchar(260) NOT NULL,
        [ContentType] nvarchar(100) NOT NULL,
        [Size] bigint NOT NULL,
        [Sha256] nvarchar(64) NOT NULL,
        [Context] nvarchar(120) NOT NULL,
        [Data] varbinary(max) NOT NULL,
        [UploadedBy] nvarchar(200) NOT NULL,
        [At] datetime2 NOT NULL,
        CONSTRAINT [PK_Files] PRIMARY KEY ([Id])
    );
    GO


    CREATE TABLE [PasswordHistory] (
        [Id] int NOT NULL IDENTITY,
        [UserId] int NOT NULL,
        [Hash] nvarchar(400) NOT NULL,
        [At] datetime2 NOT NULL,
        CONSTRAINT [PK_PasswordHistory] PRIMARY KEY ([Id])
    );
    GO


    CREATE TABLE [RecoveryCodes] (
        [Id] int NOT NULL IDENTITY,
        [UserId] int NOT NULL,
        [Hash] nvarchar(100) NOT NULL,
        [UsedAt] datetime2 NULL,
        CONSTRAINT [PK_RecoveryCodes] PRIMARY KEY ([Id])
    );
    GO


    CREATE TABLE [Sessions] (
        [Id] nvarchar(64) NOT NULL,
        [UserId] int NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [LastSeenAt] datetime2 NOT NULL,
        [ExpiresAt] datetime2 NOT NULL,
        [MfaPassed] bit NOT NULL,
        [Revoked] bit NOT NULL,
        [Ip] nvarchar(64) NULL,
        [UserAgent] nvarchar(300) NULL,
        CONSTRAINT [PK_Sessions] PRIMARY KEY ([Id])
    );
    GO


    CREATE TABLE [Users] (
        [Id] int NOT NULL IDENTITY,
        [Email] nvarchar(200) NOT NULL,
        [EmpKey] nvarchar(20) NOT NULL,
        [Role] nvarchar(20) NOT NULL,
        [PasswordHash] nvarchar(400) NOT NULL,
        [PasswordChangedAt] datetime2 NOT NULL,
        [MustChangePassword] bit NOT NULL,
        [FailedCount] int NOT NULL,
        [LockedUntil] datetime2 NULL,
        [MfaSecretEnc] nvarchar(600) NULL,
        [MfaEnabled] bit NOT NULL,
        [MfaLastStep] bigint NOT NULL,
        [Disabled] bit NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [LastLoginAt] datetime2 NULL,
        CONSTRAINT [PK_Users] PRIMARY KEY ([Id])
    );
    GO


    CREATE INDEX [IX_Audit_At] ON [Audit] ([At]);
    GO


    CREATE UNIQUE INDEX [IX_Docs_Collection_Key] ON [Docs] ([Collection], [Key]);
    GO


    CREATE INDEX [IX_Files_EmpKey] ON [Files] ([EmpKey]);
    GO


    CREATE INDEX [IX_PasswordHistory_UserId] ON [PasswordHistory] ([UserId]);
    GO


    CREATE INDEX [IX_RecoveryCodes_UserId] ON [RecoveryCodes] ([UserId]);
    GO


    CREATE INDEX [IX_Sessions_UserId] ON [Sessions] ([UserId]);
    GO


    CREATE UNIQUE INDEX [IX_Users_Email] ON [Users] ([Email]);
    GO


    CREATE UNIQUE INDEX [IX_Users_EmpKey] ON [Users] ([EmpKey]);
    GO



