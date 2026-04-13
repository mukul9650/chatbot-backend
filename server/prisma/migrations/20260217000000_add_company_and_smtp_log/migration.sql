-- CreateTable
CREATE TABLE "companies" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "emailId" TEXT NOT NULL,
    "infoEmail" TEXT NOT NULL,
    "mobileNo" TEXT NOT NULL,
    "altMobileNo" TEXT,
    "salesMobileNo" TEXT NOT NULL,
    "salesEmailId" TEXT NOT NULL,
    "supportMobileNo" TEXT NOT NULL,
    "supportEmailId" TEXT NOT NULL,
    "accountsEmailId" TEXT NOT NULL,
    "pan" TEXT NOT NULL,
    "gstin" TEXT NOT NULL,
    "website" TEXT NOT NULL,
    "addressLine1" TEXT NOT NULL,
    "addressLine2" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "pincode" TEXT,
    "country" TEXT,    
    "smtpHost" TEXT,
    "smtpPort" INTEGER,
    "smtpUser" TEXT,
    "smtpPasswordEnc" TEXT,
    "smtpFromEmail" TEXT,
    "smtpSecure" BOOLEAN NOT NULL DEFAULT false,
    "smtpVerifySsl" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "companies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "smtp_test_logs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "companyId" UUID NOT NULL,
    "success" BOOLEAN NOT NULL,
    "message" TEXT,
    "recipient" TEXT,
    "rawError" TEXT,
    "testedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "testedById" UUID,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "metadata" JSONB,

    CONSTRAINT "smtp_test_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "companies_isActive_idx" ON "companies"("isActive");

-- CreateIndex
CREATE INDEX "smtp_test_logs_companyId_idx" ON "smtp_test_logs"("companyId");
-- CreateIndex
CREATE INDEX "smtp_test_logs_testedAt_idx" ON "smtp_test_logs"("testedAt");
-- CreateIndex
CREATE INDEX "smtp_test_logs_success_idx" ON "smtp_test_logs"("success");

-- AddForeignKey
ALTER TABLE "smtp_test_logs" ADD CONSTRAINT "smtp_test_logs_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "smtp_test_logs" ADD CONSTRAINT "smtp_test_logs_testedById_fkey" FOREIGN KEY ("testedById") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
