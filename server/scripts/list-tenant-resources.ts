import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const resources = await (prisma as any).tenantPermission.groupBy({
        by: ['resource'],
        _count: {
            id: true
        }
    });

    console.log(JSON.stringify(resources, null, 2));
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
