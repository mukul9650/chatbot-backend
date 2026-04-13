import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    console.log('Consolidating Knowledge Source Masters...');

    // 1. Delete docx and pdf
    await (prisma as any).knowledgeSourceMaster.deleteMany({
        where: {
            slug: { in: ['pdf', 'docx'] }
        }
    });

    // 2. Upsert document
    await (prisma as any).knowledgeSourceMaster.upsert({
        where: { slug: 'document' },
        update: {
            name: 'Document',
            icon: 'fas fa-file-alt',
            description: 'Upload PDF, Word, or other text documents',
            isActive: true
        },
        create: {
            name: 'Document',
            slug: 'document',
            icon: 'fas fa-file-alt',
            description: 'Upload PDF, Word, or other text documents',
            isActive: true
        }
    });

    console.log('Consolidation completed.');
}

main().catch(console.error).finally(() => prisma.$disconnect());
