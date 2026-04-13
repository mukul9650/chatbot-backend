import nodemailer from 'nodemailer';
import prisma from '@/config/database';
import { NotFoundError, BadRequestError } from '@/utils/errors';
import { decryptSmtpPassword } from '@/utils/encryption';

const db = prisma as any;

export interface SmtpTestOptions {
  companyId: string;
  recipient?: string;
  testedById?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
}

export interface SmtpTestResult {
  success: boolean;
  message: string;
  recipient?: string;
  rawError?: string;
  logId: string;
}

/**
 * Test SMTP for a company: connect and optionally send a test email.
 * Logs result to smtp_test_logs.
 */
export async function testSmtp(options: SmtpTestOptions): Promise<SmtpTestResult> {
  const { companyId, recipient, testedById, ipAddress, userAgent } = options;

  const company = await db.company.findUnique({
    where: { id: companyId },
  });
  if (!company) throw new NotFoundError('Company not found');

  const host = company.smtpHost;
  const port = company.smtpPort ?? 587;
  const user = company.smtpUser;
  const password = decryptSmtpPassword(company.smtpPasswordEnc);
  const fromEmail = company.smtpFromEmail ?? company.emailId;

  if (!host || !user) {
    await db.smtpTestLog.create({
      data: {
        companyId,
        success: false,
        message: 'SMTP not configured: host and user are required',
        recipient: recipient ?? null,
        testedById: testedById ?? null,
        ipAddress: ipAddress ?? null,
        userAgent: userAgent ?? null,
      },
    });
    throw new BadRequestError('SMTP not configured. Please set Host and Email in SMTP settings.');
  }

  if (!password) {
    await db.smtpTestLog.create({
      data: {
        companyId,
        success: false,
        message: 'SMTP password not set or could not be decrypted',
        recipient: recipient ?? null,
        testedById: testedById ?? null,
        ipAddress: ipAddress ?? null,
        userAgent: userAgent ?? null,
      },
    });
    throw new BadRequestError('SMTP password is not set. Save the company with an SMTP password first.');
  }

  const to = recipient || user;
  let success = false;
  let message = '';
  let rawError: string | null = null;

  try {
    const transporter = nodemailer.createTransport({
      host,
      port: Number(port),
      secure: company.smtpSecure ?? false,
      auth: { user, pass: password },
      tls: { rejectUnauthorized: company.smtpVerifySsl ?? false },
    });

    await transporter.verify();
    success = true;
    message = 'SMTP connection verified successfully.';

    // Optionally send a test email
    if (to) {
      await transporter.sendMail({
        from: fromEmail,
        to,
        subject: 'SMTP Test – ' + (company.name || 'Company'),
        text: `This is a test email from ${company.name || 'your company'} to verify SMTP configuration. Sent at ${new Date().toISOString()}.`,
      });
      message = `Email sent successfully to ${to}. Connection verified.`;
    }
  } catch (err: any) {
    success = false;
    rawError = err?.message || String(err);
    message = rawError;
  }

  const log = await db.smtpTestLog.create({
    data: {
      companyId,
      success,
      message,
      recipient: to || null,
      rawError,
      testedById: testedById ?? null,
      ipAddress: ipAddress ?? null,
      userAgent: userAgent ?? null,
    },
  });

  return {
    success,
    message,
    recipient: to || undefined,
    rawError: rawError ?? undefined,
    logId: log.id,
  };
}

/**
 * List SMTP test logs for a company (paginated).
 */
export async function getSmtpLogs(
  companyId: string,
  page: number = 1,
  limit: number = 20
) {
  const exists = await db.company.findUnique({ where: { id: companyId } });
  if (!exists) throw new NotFoundError('Company not found');

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    db.smtpTestLog.findMany({
      where: { companyId },
      orderBy: { testedAt: 'desc' },
      skip,
      take: limit,
      include: {
        testedBy: { select: { id: true, email: true, name: true } },
      },
    }),
    db.smtpTestLog.count({ where: { companyId } }),
  ]);
  return { items, total, page, limit };
}
