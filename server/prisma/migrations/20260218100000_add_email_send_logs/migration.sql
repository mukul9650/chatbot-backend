-- CreateTable
CREATE TABLE "email_send_logs" (
    "id" UUID NOT NULL,
    "templateKey" TEXT NOT NULL,
    "to" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "errorMessage" TEXT,
    "tenantId" UUID,
    "companyId" UUID,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "email_send_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "email_send_logs_templateKey_idx" ON "email_send_logs"("templateKey");

-- CreateIndex
CREATE INDEX "email_send_logs_to_idx" ON "email_send_logs"("to");

-- CreateIndex
CREATE INDEX "email_send_logs_status_idx" ON "email_send_logs"("status");

-- CreateIndex
CREATE INDEX "email_send_logs_tenantId_idx" ON "email_send_logs"("tenantId");

-- CreateIndex
CREATE INDEX "email_send_logs_companyId_idx" ON "email_send_logs"("companyId");

-- CreateIndex
CREATE INDEX "email_send_logs_createdAt_idx" ON "email_send_logs"("createdAt");

-- AddForeignKey
ALTER TABLE "email_send_logs" ADD CONSTRAINT "email_send_logs_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "email_send_logs" ADD CONSTRAINT "email_send_logs_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE SET NULL ON UPDATE CASCADE;
