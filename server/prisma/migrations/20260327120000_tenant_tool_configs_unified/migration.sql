-- Unified tenant tool storage (all tool types in one table; type-specific data in `config` JSON).

CREATE TABLE "tenant_tool_configs" (
    "id" UUID NOT NULL,
    "tenantId" UUID NOT NULL,
    "aiToolsMasterId" UUID NOT NULL,
    "toolKey" VARCHAR(64) NOT NULL,
    "displayName" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "config" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tenant_tool_configs_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "tenant_tool_configs_tenantId_idx" ON "tenant_tool_configs"("tenantId");
CREATE INDEX "tenant_tool_configs_tenantId_toolKey_idx" ON "tenant_tool_configs"("tenantId", "toolKey");
CREATE INDEX "tenant_tool_configs_tenantId_aiToolsMasterId_idx" ON "tenant_tool_configs"("tenantId", "aiToolsMasterId");

ALTER TABLE "tenant_tool_configs" ADD CONSTRAINT "tenant_tool_configs_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "tenant_tool_configs" ADD CONSTRAINT "tenant_tool_configs_aiToolsMasterId_fkey" FOREIGN KEY ("aiToolsMasterId") REFERENCES "ai_tools_master"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Copy from legacy HTTP-only table when present (preserves ids for agent_tool_bindings.toolConfigId)
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = 'tenant_api_caller_configs'
    ) THEN
        INSERT INTO "tenant_tool_configs" ("id", "tenantId", "aiToolsMasterId", "toolKey", "displayName", "description", "isActive", "config", "createdAt", "updatedAt")
        SELECT
            t."id",
            t."tenantId",
            t."aiToolsMasterId",
            m."name",
            t."displayName",
            t."description",
            t."isActive",
            jsonb_strip_nulls(jsonb_build_object(
                'method', t."method"::text,
                'url', t."url",
                'authType', COALESCE(t."authType"::text, 'NONE'),
                'authBasicUser', t."authBasicUser",
                'authBasicPassword', t."authBasicPassword",
                'authBearerToken', t."authBearerToken",
                'headers', COALESCE(t."headers", '{}'::jsonb),
                'queryParams', t."queryParams",
                'bodyTemplate', t."bodyTemplate",
                'timeoutSeconds', t."timeoutSeconds"
            )),
            t."createdAt",
            t."updatedAt"
        FROM "tenant_api_caller_configs" t
        INNER JOIN "ai_tools_master" m ON m."id" = t."aiToolsMasterId";

        DROP TABLE "tenant_api_caller_configs";
    END IF;
END $$;

-- Align agent bindings with tenant_tool_configs.toolKey (was TENANT_API_CALLER)
UPDATE "agent_tool_bindings" SET "toolKind" = 'api_caller' WHERE "toolKind" IN ('TENANT_API_CALLER', 'tenant_api_caller');

DROP TYPE IF EXISTS "TenantApiCallerAuthType";
DROP TYPE IF EXISTS "TenantApiCallerHttpMethod";
