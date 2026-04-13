import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/** Upsert one menu by name - never deletes existing data */
async function upsertMenu(data: {
    id: string;
    name: string;
    displayName: string;
    route: string | null;
    icon: string | null;
    parentId: string | null;
    order: number;
    isActive: boolean;
}) {
    await prisma.clientMenu.upsert({
        where: { name: data.name },
        create: data,
        update: {
            icon: data.icon,
            displayName: data.displayName,
            route: data.route,
            order: data.order,
            isActive: data.isActive
        },
    });
}

async function seedClientMenus() {
    console.log('🌱 Seeding client menus (upsert with updates)...');

    try {
        // Root menus
        const rootMenus = [
            { id: '24e51fdf-66a9-427f-87e8-f716d0da9203', name: 'dashboard', displayName: 'Dashboard', route: '/dashboard', icon: 'dashboard', parentId: null, order: 1, isActive: true },
            { id: '2c323dbe-ad24-4e5f-a386-80b9e6172a93', name: 'users', displayName: 'Users', route: '/users', icon: 'people', parentId: null, order: 2, isActive: true },
            { id: '1adbb913-3901-4902-b8ca-a5204c0434e3', name: 'roles', displayName: 'Roles', route: '/settings/roles', icon: 'admin_panel_settings', parentId: null, order: 3, isActive: true },
            { id: 'd9f55bf0-fa6d-4951-ace6-aea1674b4db1', name: 'integrations', displayName: 'Integrations', route: '/integrations', icon: 'extension', parentId: null, order: 4, isActive: true },
            { id: 'a7b8c9d0-e1f2-4a3b-5c6d-7e8f9a0b1c2d', name: 'live-monitoring', displayName: 'Live Monitoring', route: '/live-monitoring', icon: 'fas fa-headset', parentId: null, order: 4.5, isActive: true },
            { id: 'e8a1b2c3-d4e5-4f6a-b7c8-d9e0f1a2b3c4', name: 'form-builder', displayName: 'Form Builder', route: '/form-builder', icon: 'dynamic_form', parentId: null, order: 5, isActive: true },
            { id: 'f623c9e9-abcf-4ec8-b0c8-3075aa5ebe65', name: 'activity', displayName: 'Activity', route: '/activity', icon: 'timeline', parentId: null, order: 6, isActive: true },
            { id: 'ecf4667b-8f48-4cc7-8c3d-e650cb3f617a', name: 'support', displayName: 'Support', route: '/support', icon: 'support', parentId: null, order: 7, isActive: true },
            { id: '9ff4720f-ea1e-4bcf-a440-709dc9d23a07', name: 'settings', displayName: 'Settings', route: '/settings', icon: 'settings', parentId: null, order: 8, isActive: true },
            { id: 'd3d0d5fe-2582-4749-8f37-31fe22d5dfaa', name: 'billing', displayName: 'Billing', route: '/billing', icon: 'billing', parentId: null, order: 9, isActive: true },
            { id: 'f1111111-1111-4111-8111-111111111111', name: 'tools', displayName: 'Tools', route: '/tools', icon: 'fas fa-screwdriver-wrench', parentId: null, order: 10, isActive: true },
        ];

        for (const m of rootMenus) {
            await upsertMenu(m);
        }

        const settingsId = '9ff4720f-ea1e-4bcf-a440-709dc9d23a07';
        const billingId = 'd3d0d5fe-2582-4749-8f37-31fe22d5dfaa';

        // Settings children (Members, Security, Notifications removed from portal menus)
        await upsertMenu({ id: 'b2c3d4e5-f6a7-8901-bcde-f12345678901', name: 'organization', displayName: 'Organization', route: '/settings/organization', icon: 'fas fa-building', parentId: settingsId, order: 1, isActive: true });
        await upsertMenu({ id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890', name: 'invitations', displayName: 'Team Invitations', route: '/settings/invitations', icon: 'fas fa-envelope', parentId: settingsId, order: 2, isActive: true });
        await upsertMenu({ id: '01234567-890a-bcde-f012-34567890abcd', name: 'api-keys', displayName: 'API Keys', route: '/settings/api-keys', icon: 'fas fa-key', parentId: settingsId, order: 3, isActive: true });

        // Single Tools entry only (no per-external-tool submenu). Configurations use /tools/add + tool dropdown.
        await prisma.clientMenu.updateMany({
            where: { name: 'tools-api-caller' },
            data: { isActive: false },
        });

        // Removed portal menus: Usage/Advanced analytics, Help, Tickets, Members, Security, Notifications
        await prisma.clientMenu.updateMany({
            where: {
                name: {
                    in: ['members', 'security', 'notifications', 'analytics', 'advanced', 'help', 'tickets'],
                },
            },
            data: { isActive: false },
        });

        // Billing children
        await upsertMenu({ id: '22bdcebc-bfc4-43ec-9b5e-11b67de22068', name: 'subscription', displayName: 'Subscription', route: '/billing/subscription', icon: 'fas fa-calendar-check', parentId: billingId, order: 1, isActive: true });
        await upsertMenu({ id: '24d0d414-0d5d-46c8-b44d-cc55b3ae368f', name: 'plans', displayName: 'Plans', route: '/billing/plans', icon: 'fas fa-list-alt', parentId: billingId, order: 2, isActive: true });
        await upsertMenu({ id: 'c10d71af-041f-4cd1-a9b4-fb7a3eaba25a', name: 'history', displayName: 'History', route: '/billing/history', icon: 'fas fa-history', parentId: billingId, order: 3, isActive: true });

        console.log('✓ Upserted root menus + Team Invitations + Billing (subscription, plans, history) with real icons');

        const count = await prisma.clientMenu.count();
        console.log(`\n✅ client_menus now has ${count} menu(s). Run permission sync so tenant permissions stay in sync.`);

        const allMenus = await prisma.clientMenu.findMany({ orderBy: [{ order: 'asc' }, { name: 'asc' }] });
        console.log('\n📋 Menu List:');
        allMenus.forEach(menu => {
            const parent = menu.parentId ? ` (parent: ${menu.parentId})` : '';
            console.log(`  ${menu.displayName} – ${menu.route || '-'}${parent}`);
        });
    } catch (error) {
        console.error('❌ Error seeding client menus:', error);
        throw error;
    } finally {
        await prisma.$disconnect();
    }
}

// Run the seed function
seedClientMenus()
    .then(() => {
        console.log('\n🎉 Seeding completed successfully!');
    })
    .catch((error) => {
        console.error('\n💥 Seeding failed:', error);
    });
