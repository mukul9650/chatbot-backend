-- One display name per tenant (app trims before save; DB enforces uniqueness on stored values)
ALTER TABLE "tenant_tool_configs" ADD CONSTRAINT "tenant_tool_configs_tenantId_displayName_key" UNIQUE ("tenantId", "displayName");
