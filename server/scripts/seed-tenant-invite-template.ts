/**
 * Creates or updates the tenant_invite email template required for invite emails.
 * Run from backend-crm/server: npx tsx scripts/seed-tenant-invite-template.ts
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const inviteSubject = "You're invited to join {{tenantName}}";
const inviteBodyHtml = `<!DOCTYPE html><html><body style="font-family:sans-serif;">
<p>Hi,</p>
<p><strong>{{inviterName}}</strong> has invited you to join <strong>{{tenantName}}</strong> as <strong>{{roleName}}</strong>.</p>
<p>Click the link below to set your password and join (link expires in {{expiryDays}} days):</p>
<p><a href="{{inviteLink}}" style="background:#2563eb;color:white;padding:10px 20px;text-decoration:none;border-radius:6px;">Accept invitation</a></p>
<p>Or copy this URL: {{inviteLink}}</p>
<p>If you didn't expect this email, you can ignore it.</p>
</body></html>`;
const inviteBodyText = `Hi,

{{inviterName}} has invited you to join {{tenantName}} as {{roleName}}.

Accept by visiting: {{inviteLink}}

Link expires in {{expiryDays}} days.`;
const variableNames = ['inviteLink', 'recipientEmail', 'tenantName', 'inviterName', 'roleName', 'expiryDays', 'planStartDate', 'planEndDate', 'daysLeft'];

async function main() {
  const db = prisma as any;
  if (!db.emailTemplate) {
    console.error('❌ EmailTemplate model not found. Run migrations first.');
    process.exit(1);
  }
  await db.emailTemplate.upsert({
    where: { key: 'tenant_invite' },
    update: {
      name: 'Tenant invite',
      subject: inviteSubject,
      bodyHtml: inviteBodyHtml,
      bodyText: inviteBodyText,
      variableNames,
    },
    create: {
      key: 'tenant_invite',
      name: 'Tenant invite',
      description: 'Sent when a tenant user invites someone to join the organization',
      subject: inviteSubject,
      bodyHtml: inviteBodyHtml,
      bodyText: inviteBodyText,
      variableNames,
      isActive: true,
    },
  });
  console.log('✅ Email template tenant_invite created/updated.');
}

main()
  .catch((e) => {
    console.error('❌ Error:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
