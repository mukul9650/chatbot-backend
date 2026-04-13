
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function updateDb() {
    try {
        console.log('Connected to database via Prisma');

        // Add config column to agents table
        await prisma.$executeRawUnsafe(`
      ALTER TABLE "agents" 
      ADD COLUMN IF NOT EXISTS "config" JSONB DEFAULT '{}';
    `);

        console.log('Successfully added config column to agents table');

    } catch (err) {
        console.error('Error updating database:', err);
    } finally {
        await prisma.$disconnect();
    }
}

updateDb();
