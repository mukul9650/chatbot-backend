import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const rootMenus = await prisma.clientMenu.findMany({
        where: { parentId: null },
        include: {
            children: {
                orderBy: { order: 'asc' }
            }
        },
        orderBy: { order: 'asc' }
    });

    console.log(JSON.stringify(rootMenus, null, 2));
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
