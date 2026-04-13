-- CreateTable
CREATE TABLE "agent_tool_bindings" (
    "id" UUID NOT NULL,
    "agentId" UUID NOT NULL,
    "toolKind" VARCHAR(64) NOT NULL,
    "toolConfigId" UUID NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "fieldMappings" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "agent_tool_bindings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "agent_tool_bindings_agentId_toolKind_toolConfigId_key" ON "agent_tool_bindings"("agentId", "toolKind", "toolConfigId");

-- CreateIndex
CREATE INDEX "agent_tool_bindings_agentId_idx" ON "agent_tool_bindings"("agentId");

-- CreateIndex
CREATE INDEX "agent_tool_bindings_toolKind_toolConfigId_idx" ON "agent_tool_bindings"("toolKind", "toolConfigId");

-- AddForeignKey
ALTER TABLE "agent_tool_bindings" ADD CONSTRAINT "agent_tool_bindings_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "agents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Migrate from agent_api_caller_bindings if that table exists (replaces per-tool binding table with one common table)
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = 'agent_api_caller_bindings'
    ) THEN
        INSERT INTO "agent_tool_bindings" ("id", "agentId", "toolKind", "toolConfigId", "enabled", "fieldMappings", "createdAt", "updatedAt")
        SELECT gen_random_uuid(), "agentId", 'TENANT_API_CALLER', "tenantApiCallerConfigId", "enabled", "fieldMappings", "createdAt", "updatedAt"
        FROM "agent_api_caller_bindings";

        DROP TABLE "agent_api_caller_bindings";
    END IF;
END $$;
