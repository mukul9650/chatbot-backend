import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const adminUsers = await (prisma as any).adminUser.findMany({
        include: {
            backendRole: {
                include: {
                    backendRolePermissions: {
                        include: {
                            permission: true
                        }
                    }
                }
            }
        }
    });

    console.log(JSON.stringify(adminUsers, null, 2));
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
