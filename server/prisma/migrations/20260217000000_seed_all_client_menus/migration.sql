-- Insert all client menus (roots + children). Safe: ON CONFLICT (name) DO NOTHING.

-- Root menus
INSERT INTO client_menus (id, name, "displayName", route, icon, "parentId", "order", "isActive", "createdAt", "updatedAt") VALUES
  ('24e51fdf-66a9-427f-87e8-f716d0da9203', 'dashboard', 'Dashboard', '/dashboard', 'dashboard', NULL, 1, true, NOW(), NOW()),
  ('2c323dbe-ad24-4e5f-a386-80b9e6172a93', 'users', 'Users', '/users', 'people', NULL, 2, true, NOW(), NOW()),
  ('1adbb913-3901-4902-b8ca-a5204c0434e3', 'roles', 'Roles', '/settings/roles', 'admin_panel_settings', NULL, 3, true, NOW(), NOW()),
  ('d9f55bf0-fa6d-4951-ace6-aea1674b4db1', 'integrations', 'Integrations', '/integrations', 'extension', NULL, 4, true, NOW(), NOW()),
  ('f623c9e9-abcf-4ec8-b0c8-3075aa5ebe65', 'activity', 'Activity', '/activity', 'timeline', NULL, 5, true, NOW(), NOW()),
  ('ecf4667b-8f48-4cc7-8c3d-e650cb3f617a', 'support', 'Support', '/support', 'support', NULL, 6, true, NOW(), NOW()),
  ('9ff4720f-ea1e-4bcf-a440-709dc9d23a07', 'settings', 'Settings', '/settings', 'settings', NULL, 7, true, NOW(), NOW()),
  ('d3d0d5fe-2582-4749-8f37-31fe22d5dfaa', 'billing', 'Billing', '/billing', 'billing', NULL, 8, true, NOW(), NOW())
ON CONFLICT (name) DO NOTHING;

-- Settings child: Team Invitations
INSERT INTO client_menus (id, name, "displayName", route, icon, "parentId", "order", "isActive", "createdAt", "updatedAt") VALUES
  ('a1b2c3d4-e5f6-7890-abcd-ef1234567890', 'invitations', 'Team Invitations', '/settings/invitations', 'mail', '9ff4720f-ea1e-4bcf-a440-709dc9d23a07', 1, true, NOW(), NOW())
ON CONFLICT (name) DO NOTHING;

-- Billing children
INSERT INTO client_menus (id, name, "displayName", route, icon, "parentId", "order", "isActive", "createdAt", "updatedAt") VALUES
  ('22bdcebc-bfc4-43ec-9b5e-11b67de22068', 'subscription', 'Subscription', '/billing/subscription', 'subscription', 'd3d0d5fe-2582-4749-8f37-31fe22d5dfaa', 1, true, NOW(), NOW()),
  ('24d0d414-0d5d-46c8-b44d-cc55b3ae368f', 'plans', 'Plans', '/billing/plans', 'plans', 'd3d0d5fe-2582-4749-8f37-31fe22d5dfaa', 2, true, NOW(), NOW()),
  ('c10d71af-041f-4cd1-a9b4-fb7a3eaba25a', 'history', 'History', '/billing/history', 'history', 'd3d0d5fe-2582-4749-8f37-31fe22d5dfaa', 3, true, NOW(), NOW())
ON CONFLICT (name) DO NOTHING;
