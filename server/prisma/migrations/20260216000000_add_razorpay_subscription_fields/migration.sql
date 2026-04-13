-- AlterTable
ALTER TABLE "tenant_subscriptions" ADD COLUMN "razorpayCustomerId" TEXT;
ALTER TABLE "tenant_subscriptions" ADD COLUMN "razorpaySubscriptionId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "tenant_subscriptions_razorpayCustomerId_key" ON "tenant_subscriptions"("razorpayCustomerId");
CREATE UNIQUE INDEX "tenant_subscriptions_razorpaySubscriptionId_key" ON "tenant_subscriptions"("razorpaySubscriptionId");
CREATE INDEX "tenant_subscriptions_razorpayCustomerId_idx" ON "tenant_subscriptions"("razorpayCustomerId");
