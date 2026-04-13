-- Migration: Separate Tenant Permissions from Backend Permissions
-- This migration creates tenant_permission table and migrates existing data

-- Step 1: Create tenant_permission table
CREATE TABLE IF NOT EXISTS "tenant_permission" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "resource" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tenant_permission_pkey" PRIMARY KEY ("id")
);

-- Step 2: Create unique constraint on name
CREATE UNIQUE INDEX IF NOT EXISTS "tenant_permission_name_key" ON "tenant_permission"("name");

-- Step 3: Create index on resource and action
CREATE INDEX IF NOT EXISTS "tenant_permission_resource_action_idx" ON "tenant_permission"("resource", "action");

-- Step 4: Migrate existing permissions used by tenant roles to tenant_permission
-- Copy all permissions that are currently used by tenant roles (via role_permissions)
INSERT INTO "tenant_permission" ("id", "name", "description", "resource", "action", "createdAt", "updatedAt")
SELECT DISTINCT 
    p."id",
    p."name",
    p."description",
    p."resource",
    p."action",
    p."createdAt",
    NOW() as "updatedAt"
FROM "permissions" p
INNER JOIN "role_permissions" rp ON rp."permissionId" = p."id"
ON CONFLICT ("name") DO NOTHING;

-- Step 5: Add new column tenantPermissionId to role_permissions
ALTER TABLE "role_permissions" ADD COLUMN IF NOT EXISTS "tenantPermissionId" TEXT;

-- Step 6: Migrate role_permissions to use tenantPermissionId
-- Map existing permissionId to tenantPermissionId based on name match
UPDATE "role_permissions" rp
SET "tenantPermissionId" = tp."id"
FROM "permissions" p
INNER JOIN "tenant_permission" tp ON tp."name" = p."name"
WHERE rp."permissionId" = p."id"
  AND rp."tenantPermissionId" IS NULL;

-- Step 7: Make tenantPermissionId NOT NULL after data migration
-- First, check if all records have been migrated
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM "role_permissions" 
        WHERE "tenantPermissionId" IS NULL
    ) THEN
        RAISE EXCEPTION 'Migration failed: Some role_permissions do not have tenantPermissionId';
    END IF;
END $$;

-- Step 8: Add foreign key constraint (if not exists)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'role_permissions_tenantPermissionId_fkey'
    ) THEN
        ALTER TABLE "role_permissions" 
            ADD CONSTRAINT "role_permissions_tenantPermissionId_fkey" 
            FOREIGN KEY ("tenantPermissionId") 
            REFERENCES "tenant_permission"("id") 
            ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- Step 9: Create unique constraint on roleId and tenantPermissionId
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_indexes 
        WHERE indexname = 'role_permissions_roleId_tenantPermissionId_key'
    ) THEN
        CREATE UNIQUE INDEX "role_permissions_roleId_tenantPermissionId_key" 
            ON "role_permissions"("roleId", "tenantPermissionId");
    END IF;
END $$;

-- Step 10: Create index on tenantPermissionId
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_indexes 
        WHERE indexname = 'role_permissions_tenantPermissionId_idx'
    ) THEN
        CREATE INDEX "role_permissions_tenantPermissionId_idx" 
            ON "role_permissions"("tenantPermissionId");
    END IF;
END $$;

-- Step 11: Remove old foreign key constraint and column
-- Drop the old foreign key constraint first
ALTER TABLE "role_permissions" 
    DROP CONSTRAINT IF EXISTS "role_permissions_permissionId_fkey";

-- Drop the old index
DROP INDEX IF EXISTS "role_permissions_permissionId_idx";
DROP INDEX IF EXISTS "role_permissions_roleId_permissionId_key";

-- Drop the old column
ALTER TABLE "role_permissions" DROP COLUMN IF EXISTS "permissionId";

-- Step 12: Remove permissions from permissions table that are now in tenant_permission
-- Only if they are NOT used by backend_role_permissions
DELETE FROM "permissions" p
WHERE EXISTS (
    SELECT 1 FROM "tenant_permission" tp WHERE tp."name" = p."name"
)
AND NOT EXISTS (
    SELECT 1 FROM "backend_role_permissions" brp WHERE brp."permissionId" = p."id"
);

-- Note: Permissions used by backend roles will remain in the permissions table
