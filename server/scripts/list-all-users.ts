import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function listUsers() {
    console.log('--- ADMIN USERS ---');
    const admins = await (prisma as any).adminUser.findMany();
    admins.forEach((a: any) => {
        console.log(`ID: ${a.id}, Email: ${a.email}, Name: ${a.name}, Role: ${a.role}`);
    });

    console.log('\n--- TENANT USERS ---');
    const users = await prisma.user.findMany();
    users.forEach((u: any) => {
        console.log(`ID: ${u.id}, Email: ${u.email}, Name: ${u.name}`);
    });

    await prisma.$disconnect();
}

listUsers().catch(console.error);
