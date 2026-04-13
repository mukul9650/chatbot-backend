-- Add preChatFormId to agents table (nullable, FK to lead_capture_forms, ON DELETE SET NULL).
-- Run this once against your database if the column is missing (e.g. psql or any SQL client).

-- Add column if not exists (safe to run multiple times)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'agents' AND column_name = 'preChatFormId'
  ) THEN
    ALTER TABLE "agents" ADD COLUMN "preChatFormId" UUID NULL;
    ALTER TABLE "agents" ADD CONSTRAINT "agents_preChatFormId_fkey"
      FOREIGN KEY ("preChatFormId") REFERENCES "lead_capture_forms"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    CREATE INDEX "agents_preChatFormId_idx" ON "agents"("preChatFormId");
  END IF;
END $$;
