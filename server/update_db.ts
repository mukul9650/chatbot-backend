
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('Adding messageLimit column...');
    try {
        await prisma.$executeRawUnsafe(`ALTER TABLE "agents" ADD COLUMN IF NOT EXISTS "messageLimit" INTEGER NOT NULL DEFAULT 10;`);
        console.log('messageLimit added.');
    } catch (e) {
        console.error('Error adding messageLimit:', e);
    }

    console.log('Adding replyLength column...');
    try {
        await prisma.$executeRawUnsafe(`ALTER TABLE "agents" ADD COLUMN IF NOT EXISTS "replyLength" INTEGER NOT NULL DEFAULT 100;`);
        console.log('replyLength added.');
    } catch (e) {
        console.error('Error adding replyLength:', e);
    }

    console.log('Adding welcomeMessage column...');
    try {
        await prisma.$executeRawUnsafe(`ALTER TABLE "agents" ADD COLUMN IF NOT EXISTS "welcomeMessage" TEXT;`);
        console.log('welcomeMessage added.');
    } catch (e) {
        console.error('Error adding welcomeMessage:', e);
    }

    console.log('Adding fallbackMessage column...');
    try {
        await prisma.$executeRawUnsafe(`ALTER TABLE "agents" ADD COLUMN IF NOT EXISTS "fallbackMessage" TEXT;`);
        console.log('fallbackMessage added.');
    } catch (e) {
        console.error('Error adding fallbackMessage:', e);
    }
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
