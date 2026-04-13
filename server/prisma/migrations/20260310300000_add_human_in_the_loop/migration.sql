-- Add Human-in-the-Loop fields to chat_sessions
ALTER TABLE "chat_sessions" ADD COLUMN "chatState" TEXT NOT NULL DEFAULT 'ai_controlled';
ALTER TABLE "chat_sessions" ADD COLUMN "humanOperatorId" UUID;
