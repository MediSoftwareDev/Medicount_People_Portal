-- Run once during the password-only rollout with the application stopped.
-- This signs all users out; it does not delete employee or authentication history.
SET XACT_ABORT ON;
BEGIN TRANSACTION;
UPDATE dbo.Sessions SET Revoked = 1 WHERE Revoked = 0;
COMMIT;
GO
