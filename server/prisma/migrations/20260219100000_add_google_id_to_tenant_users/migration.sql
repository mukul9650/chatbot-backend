-- Add googleId for Google OAuth (login/signup and account linking)
ALTER TABLE "tenant_users" ADD COLUMN IF NOT EXISTS "googleId" TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS "tenant_users_googleId_key" ON "tenant_users"("googleId");

CREATE INDEX IF NOT EXISTS "tenant_users_googleId_idx" ON "tenant_users"("googleId");
