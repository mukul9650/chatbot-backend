-- CreateEnum
CREATE TYPE "AiToolsMasterType" AS ENUM ('internal', 'external');

-- CreateTable
CREATE TABLE "ai_tools_master" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "type" "AiToolsMasterType" NOT NULL,

    CONSTRAINT "ai_tools_master_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ai_tools_master_name_key" ON "ai_tools_master"("name");

-- Seed master rows
INSERT INTO "ai_tools_master" ("id", "name", "type") VALUES
    (gen_random_uuid(), 'calculator', 'internal'),
    (gen_random_uuid(), 'api_caller', 'external');
