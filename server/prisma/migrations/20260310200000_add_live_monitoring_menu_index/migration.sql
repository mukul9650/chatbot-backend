-- Add live-monitoring menu item to client_menus
INSERT INTO client_menus (id, name, "displayName", route, icon, "parentId", "order", "isActive", "createdAt", "updatedAt") VALUES
  ('a7b8c9d0-e1f2-4a3b-5c6d-7e8f9a0b1c2d', 'live-monitoring', 'Live Monitoring', '/live-monitoring', 'fas fa-headset', NULL, 4.5, true, NOW(), NOW())
ON CONFLICT (name) DO NOTHING;

-- Add index on (tenantId, status) for fast active-chat counting in monitor stats
CREATE INDEX IF NOT EXISTS "chat_sessions_tenantId_status_idx" ON "chat_sessions" ("tenantId", "status");
