-- Add "Email send logs" as a child of Settings in backend menus (so it appears in the Settings dropdown).
-- Only inserts when a menu with name 'settings' exists (e.g. after seed has run).
INSERT INTO "menus" (id, name, "displayName", route, icon, "parentId", "order", "isActive", "createdAt", "updatedAt")
SELECT
  gen_random_uuid(),
  'email-logs',
  'Email send logs',
  '/email-logs',
  'list_alt',
  m.id,
  11,
  true,
  NOW(),
  NOW()
FROM "menus" m
WHERE m.name = 'settings'
LIMIT 1
ON CONFLICT (name) DO UPDATE SET
  "displayName" = EXCLUDED."displayName",
  route = EXCLUDED.route,
  icon = EXCLUDED.icon,
  "parentId" = EXCLUDED."parentId",
  "order" = EXCLUDED."order",
  "isActive" = EXCLUDED."isActive",
  "updatedAt" = NOW();
