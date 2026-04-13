/**
 * Creates or updates all SaaS tenant email templates.
 * Run from backend-crm/server: npx tsx scripts/seed-email-templates.ts
 */
import { PrismaClient } from '@prisma/client';
import { emailTemplatesData } from './email-templates-data';

const prisma = new PrismaClient();

async function main() {
  const db = prisma as any;
  if (!db.emailTemplate) {
    console.error('❌ EmailTemplate model not found. Run migrations first.');
    process.exit(1);
  }

  for (const t of emailTemplatesData) {
    await db.emailTemplate.upsert({
      where: { key: t.key },
      update: {
        name: t.name,
        description: t.description,
        subject: t.subject,
        bodyHtml: t.bodyHtml,
        bodyText: t.bodyText,
        variableNames: t.variableNames,
      },
      create: {
        key: t.key,
        name: t.name,
        description: t.description,
        subject: t.subject,
        bodyHtml: t.bodyHtml,
        bodyText: t.bodyText,
        variableNames: t.variableNames,
        isActive: true,
      },
    });
    console.log(`✅ ${t.key}`);
  }

  console.log(`\n✅ ${emailTemplatesData.length} email template(s) created/updated.`);
}

main()
  .catch((e) => {
    console.error('❌ Error:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
