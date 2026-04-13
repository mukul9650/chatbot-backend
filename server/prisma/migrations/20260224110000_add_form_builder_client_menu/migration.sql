-- Add Form Builder to client menus (idempotent)
INSERT INTO client_menus (id, name, "displayName", route, icon, "parentId", "order", "isActive", "createdAt", "updatedAt")
VALUES (
  'e8a1b2c3-d4e5-4f6a-b7c8-d9e0f1a2b3c4',
  'form-builder',
  'Form Builder',
  '/form-builder',
  'dynamic_form',
  NULL,
  5,
  true,
  NOW(),
  NOW()
)
ON CONFLICT (name) DO UPDATE SET
  "displayName" = EXCLUDED."displayName",
  route = EXCLUDED.route,
  icon = EXCLUDED.icon,
  "order" = EXCLUDED."order",
  "updatedAt" = NOW();
