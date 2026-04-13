-- Drop columns messageLimit and maxTokens; set replyLength default to 50
ALTER TABLE "agents" DROP COLUMN IF EXISTS "messageLimit";
ALTER TABLE "agents" DROP COLUMN IF EXISTS "maxTokens";
ALTER TABLE "agents" ALTER COLUMN "replyLength" SET DEFAULT 50;
