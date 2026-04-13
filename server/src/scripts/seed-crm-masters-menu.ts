import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('Seeding Backend CRM Masters menu...');

    // 1. Find or create the "Masters" parent menu
    const mastersMenu = await prisma.menu.upsert({
        where: { name: 'masters' },
        update: {
            displayName: 'Masters',
            icon: 'fas fa-database',
            order: 100,
            isActive: true
        },
        create: {
            name: 'masters',
            displayName: 'Masters',
            icon: 'fas fa-database',
            order: 100,
            isActive: true
        }
    });

    // 2. Add child menus
    const childMenus = [
        { name: 'llm_master', displayName: 'Models (LLMs)', route: '/llm', icon: 'fas fa-brain' },
        { name: 'agent_channels', displayName: 'Agent Channels', route: '/channels', icon: 'fas fa-network-wired' },
        { name: 'agent_personalities', displayName: 'Agent Personalities', route: '/personalities', icon: 'fas fa-user-tag' },
        { name: 'knowledge_types', displayName: 'Knowledge Types', route: '/knowledge-types', icon: 'fas fa-book' }
    ];

    for (let i = 0; i < childMenus.length; i++) {
        const menu = childMenus[i];
        await prisma.menu.upsert({
            where: { name: menu.name },
            update: {
                displayName: menu.displayName,
                route: menu.route,
                icon: menu.icon,
                parentId: mastersMenu.id,
                order: i,
                isActive: true
            },
            create: {
                name: menu.name,
                displayName: menu.displayName,
                route: menu.route,
                icon: menu.icon,
                parentId: mastersMenu.id,
                order: i,
                isActive: true
            }
        });
    }

    console.log('Seeding completed successfully.');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
