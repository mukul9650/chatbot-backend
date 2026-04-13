import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function listMenus() {
    try {
        const menus = await prisma.menu.findMany({
            orderBy: { order: 'asc' }
        });

        console.log('📋 All Menus:');
        menus.forEach(m => {
            console.log(`   - ${m.displayName} (Name: ${m.name}, Route: ${m.route}, ID: ${m.id}, ParentID: ${m.parentId}, isActive: ${m.isActive})`);
        });

    } catch (error) {
        console.error('Error listing menus:', error);
    } finally {
        await prisma.$disconnect();
    }
}

listMenus();
