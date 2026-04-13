import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function main() {
    const masters = await (prisma as any).knowledgeSourceMaster.findMany();
    console.log(JSON.stringify(masters, null, 2));
}
main().catch(console.error).finally(() => prisma.$disconnect());
