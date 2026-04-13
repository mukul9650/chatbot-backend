-- CreateEnum
CREATE TYPE "TenantApiCallerAuthType" AS ENUM ('NONE', 'BASIC', 'BEARER');

-- AlterTable
ALTER TABLE "tenant_api_caller_configs" ADD COLUMN "authType" "TenantApiCallerAuthType" NOT NULL DEFAULT 'NONE';
ALTER TABLE "tenant_api_caller_configs" ADD COLUMN "authBasicUser" VARCHAR(512);
ALTER TABLE "tenant_api_caller_configs" ADD COLUMN "authBasicPassword" TEXT;
ALTER TABLE "tenant_api_caller_configs" ADD COLUMN "authBearerToken" TEXT;
