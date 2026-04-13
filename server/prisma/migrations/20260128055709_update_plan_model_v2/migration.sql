/*
  Warnings:

  - Changed the type of `name` on the `subscription_plans` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Made the column `maxUsers` on table `subscription_plans` required. This step will fail if there are existing NULL values in that column.
  - Made the column `maxStorage` on table `subscription_plans` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "subscription_plans" 
ALTER COLUMN "name" TYPE TEXT USING "name"::TEXT,
ADD COLUMN     "allowedAiModels" JSONB,
ADD COLUMN     "analyticsLevel" TEXT NOT NULL DEFAULT 'None',
ADD COLUMN     "apiAccess" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "compliance" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "customBranding" TEXT NOT NULL DEFAULT 'None',
ADD COLUMN     "customDomain" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "customIntegrations" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isPublic" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "maxApiCallsPerMonth" INTEGER NOT NULL DEFAULT -1,
ADD COLUMN     "maxConversationsPerMonth" INTEGER NOT NULL DEFAULT -1,
ADD COLUMN     "maxDocuments" INTEGER NOT NULL DEFAULT -1,
ADD COLUMN     "maxMessagesPerConversation" INTEGER NOT NULL DEFAULT -1,
ADD COLUMN     "sla" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "sso" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "webhooks" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "yearlyPrice" DECIMAL(10,2),
ALTER COLUMN "interval" SET DEFAULT 'monthly',
ALTER COLUMN "maxUsers" SET NOT NULL,
ALTER COLUMN "maxUsers" SET DEFAULT -1,
ALTER COLUMN "maxStorage" SET NOT NULL,
ALTER COLUMN "maxStorage" SET DEFAULT -1;

-- Update existing names to lowercase to match seed script
UPDATE "subscription_plans" SET "name" = LOWER("name");

-- DropEnum
DROP TYPE "SubscriptionPlan";

