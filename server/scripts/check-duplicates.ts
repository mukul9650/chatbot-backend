import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkDuplicates() {
    const adminEmail = 'admin@platform.com';

    console.log(`Checking duplicates for: ${adminEmail}`);

    const admin = await (prisma as any).adminUser.findUnique({
        where: { email: adminEmail }
    });

    const user = await prisma.user.findUnique({
        where: { email: adminEmail }
    });

    console.log('--- AdminUser Record ---');
    if (admin) {
        console.log(`ID: ${admin.id}`);
        console.log(`Email: ${admin.email}`);
    } else {
        console.log('Not found in AdminUser table');
    }

    console.log('\n--- User Record ---');
    if (user) {
        console.log(`ID: ${user.id}`);
        console.log(`Email: ${user.email}`);
    } else {
        console.log('Not found in User table');
    }

    await prisma.$disconnect();
}

checkDuplicates().catch(console.error);
