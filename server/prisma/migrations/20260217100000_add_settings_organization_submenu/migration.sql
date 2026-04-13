-- Add Organization as Settings submenu (order 1). Set Team Invitations to order 2.
INSERT INTO client_menus (id, name, "displayName", route, icon, "parentId", "order", "isActive", "createdAt", "updatedAt")
VALUES (
  'b2c3d4e5-f6a7-8901-bcde-f12345678901',
  'organization',
  'Organization',
  '/settings/organization',
  'business',
  '9ff4720f-ea1e-4bcf-a440-709dc9d23a07',
  1,
  true,
  NOW(),
  NOW()
)
ON CONFLICT (name) DO NOTHING;

-- Ensure Team Invitations is order 2 under Settings
UPDATE client_menus SET "order" = 2 WHERE name = 'invitations' AND "parentId" = '9ff4720f-ea1e-4bcf-a440-709dc9d23a07';
