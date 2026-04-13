const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    console.log('🔧 Fixing Admin User role associations...');

    const roles = await prisma.backendRole.findMany();
    const superAdminRole = roles.find(r => r.name === 'SUPER_ADMIN');

    if (!superAdminRole) {
        console.error('❌ SUPER_ADMIN role not found in BackendRole table');
        return;
    }

    const result = await prisma.adminUser.updateMany({
        where: {
            OR: [
                { backendRoleId: null }
            ]
        },
        data: {
            backendRoleId: superAdminRole.id
        }
    });

    console.log(`✅ Updated ${result.count} admin users with SUPER_ADMIN role`);
}

main()
    .catch((e) => {
        console.error('❌ Error fixing admin roles:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
