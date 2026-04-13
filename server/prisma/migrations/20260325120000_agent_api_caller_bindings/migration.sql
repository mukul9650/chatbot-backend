-- CreateTable
CREATE TABLE "agent_api_caller_bindings" (
    "id" UUID NOT NULL,
    "agentId" UUID NOT NULL,
    "tenantApiCallerConfigId" UUID NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "fieldMappings" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "agent_api_caller_bindings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "agent_api_caller_bindings_agentId_tenantApiCallerConfigId_key" ON "agent_api_caller_bindings"("agentId", "tenantApiCallerConfigId");

-- CreateIndex
CREATE INDEX "agent_api_caller_bindings_agentId_idx" ON "agent_api_caller_bindings"("agentId");

-- CreateIndex
CREATE INDEX "agent_api_caller_bindings_tenantApiCallerConfigId_idx" ON "agent_api_caller_bindings"("tenantApiCallerConfigId");

-- AddForeignKey
ALTER TABLE "agent_api_caller_bindings" ADD CONSTRAINT "agent_api_caller_bindings_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "agents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agent_api_caller_bindings" ADD CONSTRAINT "agent_api_caller_bindings_tenantApiCallerConfigId_fkey" FOREIGN KEY ("tenantApiCallerConfigId") REFERENCES "tenant_api_caller_configs"("id") ON DELETE CASCADE ON UPDATE CASCADE;
