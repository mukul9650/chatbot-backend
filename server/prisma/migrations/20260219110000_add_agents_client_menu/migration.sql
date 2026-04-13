-- Add agents client menu (idempotent: ON CONFLICT DO NOTHING)
INSERT INTO client_menus (id, name, "displayName", route, icon, "parentId", "order", "isActive", "createdAt", "updatedAt")
VALUES (gen_random_uuid(), 'agents', 'Agents', '/agents', 'smart_toy', NULL, 4, true, NOW(), NOW())
ON CONFLICT (name) DO NOTHING;
