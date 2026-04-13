-- Restore Billing root and its children (subscription, plans, history) in client_menus
-- Safe to run: ON CONFLICT (name) DO NOTHING

-- Billing (root)
INSERT INTO client_menus (id, name, "displayName", route, icon, "parentId", "order", "isActive", "createdAt", "updatedAt")
VALUES (
  'd3d0d5fe-2582-4749-8f37-31fe22d5dfaa',
  'billing',
  'Billing',
  '/billing',
  'billing',
  NULL,
  8,
  true,
  NOW(),
  NOW()
)
ON CONFLICT (name) DO NOTHING;

-- Billing children (parentId = billing id)
INSERT INTO client_menus (id, name, "displayName", route, icon, "parentId", "order", "isActive", "createdAt", "updatedAt")
VALUES
  ('22bdcebc-bfc4-43ec-9b5e-11b67de22068', 'subscription', 'Subscription', '/billing/subscription', 'subscription', 'd3d0d5fe-2582-4749-8f37-31fe22d5dfaa', 1, true, NOW(), NOW()),
  ('24d0d414-0d5d-46c8-b44d-cc55b3ae368f', 'plans', 'Plans', '/billing/plans', 'plans', 'd3d0d5fe-2582-4749-8f37-31fe22d5dfaa', 2, true, NOW(), NOW()),
  ('c10d71af-041f-4cd1-a9b4-fb7a3eaba25a', 'history', 'History', '/billing/history', 'history', 'd3d0d5fe-2582-4749-8f37-31fe22d5dfaa', 3, true, NOW(), NOW())
ON CONFLICT (name) DO NOTHING;
