-- Tenant API caller configs (external tool: api_caller)
CREATE TYPE "TenantApiCallerHttpMethod" AS ENUM ('GET', 'POST');

CREATE TABLE "tenant_api_caller_configs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "aiToolsMasterId" UUID NOT NULL,
    "displayName" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "method" "TenantApiCallerHttpMethod" NOT NULL,
    "url" TEXT NOT NULL,
    "headers" JSONB NOT NULL DEFAULT '{}',
    "queryParams" JSONB,
    "bodyTemplate" TEXT,
    "timeoutSeconds" INTEGER NOT NULL DEFAULT 30,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tenant_api_caller_configs_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "tenant_api_caller_configs_tenantId_idx" ON "tenant_api_caller_configs"("tenantId");
CREATE INDEX "tenant_api_caller_configs_tenantId_aiToolsMasterId_idx" ON "tenant_api_caller_configs"("tenantId", "aiToolsMasterId");

ALTER TABLE "tenant_api_caller_configs" ADD CONSTRAINT "tenant_api_caller_configs_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "tenant_api_caller_configs" ADD CONSTRAINT "tenant_api_caller_configs_aiToolsMasterId_fkey" FOREIGN KEY ("aiToolsMasterId") REFERENCES "ai_tools_master"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Client portal: Tools parent + API caller child (dropdown)
INSERT INTO "client_menus" ("id", "name", "displayName", "route", "icon", "parentId", "order", "isActive", "createdAt", "updatedAt") VALUES
  ('f1111111-1111-4111-8111-111111111111', 'tools', 'Tools', NULL, 'fas fa-screwdriver-wrench', NULL, 10, true, NOW(), NOW()),
  ('f1111111-1111-4111-8111-222222222222', 'tools-api-caller', 'API caller', '/tools/api-caller', 'fas fa-plug', 'f1111111-1111-4111-8111-111111111111', 1, true, NOW(), NOW())
ON CONFLICT ("name") DO NOTHING;
