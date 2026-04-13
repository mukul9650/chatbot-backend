-- No DELETEs or UPDATEs; inserts only. ON CONFLICT DO NOTHING so existing data is never overwritten or removed.
-- Ensure Settings parent exists so parentId FK is satisfied when this migration runs (shadow DB applies in order).
INSERT INTO client_menus (id, name, "displayName", route, icon, "parentId", "order", "isActive", "createdAt", "updatedAt")
VALUES ('9ff4720f-ea1e-4bcf-a440-709dc9d23a07', 'settings', 'Settings', '/settings', 'settings', NULL, 7, true, NOW(), NOW())
ON CONFLICT (name) DO NOTHING;

-- Add Team Invitations as a child of Settings in client_menus
INSERT INTO client_menus (id, name, "displayName", route, icon, "parentId", "order", "isActive", "createdAt", "updatedAt")
VALUES (
  'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  'invitations',
  'Team Invitations',
  '/settings/invitations',
  'mail',
  '9ff4720f-ea1e-4bcf-a440-709dc9d23a07',
  1,
  true,
  NOW(),
  NOW()
)
ON CONFLICT (name) DO NOTHING;
