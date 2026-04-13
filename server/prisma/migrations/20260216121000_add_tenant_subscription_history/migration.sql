-- CreateTable
CREATE TABLE "tenant_subscriptions_history" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "subscriptionId" UUID,
    "planId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "reason" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT "tenant_subscriptions_history_pkey" PRIMARY KEY ("id")
);

-- Foreign keys
ALTER TABLE "tenant_subscriptions_history"
ADD CONSTRAINT "tenant_subscriptions_history_tenantId_fkey"
FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "tenant_subscriptions_history"
ADD CONSTRAINT "tenant_subscriptions_history_subscriptionId_fkey"
FOREIGN KEY ("subscriptionId") REFERENCES "tenant_subscriptions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "tenant_subscriptions_history"
ADD CONSTRAINT "tenant_subscriptions_history_planId_fkey"
FOREIGN KEY ("planId") REFERENCES "subscription_plans"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Indexes
CREATE INDEX "tenant_subscriptions_history_tenantId_idx" ON "tenant_subscriptions_history"("tenantId");
CREATE INDEX "tenant_subscriptions_history_subscriptionId_idx" ON "tenant_subscriptions_history"("subscriptionId");
CREATE INDEX "tenant_subscriptions_history_planId_idx" ON "tenant_subscriptions_history"("planId");
CREATE INDEX "tenant_subscriptions_history_createdAt_idx" ON "tenant_subscriptions_history"("createdAt");

