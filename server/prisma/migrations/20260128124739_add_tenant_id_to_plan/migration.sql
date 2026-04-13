-- AlterTable
ALTER TABLE "subscription_plans" ADD COLUMN     "tenantId" UUID;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "bio" TEXT,
ADD COLUMN     "department" TEXT,
ADD COLUMN     "designation" TEXT,
ADD COLUMN     "phone" TEXT,
ADD COLUMN     "settings" JSONB;

-- CreateIndex
CREATE INDEX "subscription_plans_tenantId_idx" ON "subscription_plans"("tenantId");

-- AddForeignKey
ALTER TABLE "subscription_plans" ADD CONSTRAINT "subscription_plans_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
