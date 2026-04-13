import nodemailer from 'nodemailer';
import prisma from '@/config/database';
import { NotFoundError, BadRequestError } from '@/utils/errors';
import { decryptSmtpPassword } from '@/utils/encryption';
import {
  getTemplateByKey,
  replaceTemplateVariables,
  type EmailTemplateVariables,
} from './email-template.service';
import { logger } from '@/utils/logger';

const db = prisma as any;

/**
 * Get first active company with SMTP configured (for sending emails).
 */
async function getCompanyForEmail(companyId?: string | null) {
  const company = companyId
    ? await db.company.findFirst({
        where: { id: companyId, isActive: true },
      })
    : await db.company.findFirst({
        where: { isActive: true },
        orderBy: { updatedAt: 'desc' },
      });
  if (!company) throw new NotFoundError('Company not found');
  const host = company.smtpHost;
  const user = company.smtpUser;
  if (!host || !user) {
    throw new BadRequestError('SMTP is not configured for this company. Configure SMTP in Company settings.');
  }
  const password = decryptSmtpPassword(company.smtpPasswordEnc);
  if (!password) {
    throw new BadRequestError('SMTP password is not set. Save the company with an SMTP password first.');
  }
  return {
    id: company.id,
    host,
    port: Number(company.smtpPort ?? 587),
    secure: Boolean(company.smtpSecure),
    auth: { user, pass: password },
    tls: { rejectUnauthorized: Boolean(company.smtpVerifySsl) },
    from: company.smtpFromEmail || company.emailId,
  };
}

export interface SendTemplateEmailOptions {
  to: string;
  companyId?: string | null;
  templateKey: string;
  variables: EmailTemplateVariables;
  /** Optional: for logging which tenant this email relates to */
  tenantId?: string | null;
  /** Optional: extra context for the log (e.g. trigger, source) */
  metadata?: Record<string, unknown> | null;
}

async function logEmailSend(params: {
  templateKey: string;
  to: string;
  subject: string;
  status: 'SENT' | 'FAILED';
  errorMessage?: string | null;
  tenantId?: string | null;
  companyId?: string | null;
  metadata?: Record<string, unknown> | null;
}): Promise<void> {
  try {
    if (db.emailSendLog) {
      await db.emailSendLog.create({
        data: {
          templateKey: params.templateKey,
          to: params.to,
          subject: params.subject,
          status: params.status,
          errorMessage: params.errorMessage ?? undefined,
          tenantId: params.tenantId ?? undefined,
          companyId: params.companyId ?? undefined,
          metadata: params.metadata ?? undefined,
        },
      });
    }
  } catch (e) {
    logger.warn('Failed to write email send log', { error: e });
  }
}

/** Extract variable names that appear as {{name}} in the given text. */
function getVariableNamesInTemplate(text: string): Set<string> {
  const set = new Set<string>();
  if (!text) return set;
  const re = /\{\{([a-zA-Z0-9_]+)\}\}/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) set.add(m[1]);
  return set;
}

/**
 * Send an email using a template and Company SMTP.
 * Only variables that appear in the template (subject/body) are used for replacement.
 * Every attempt is logged to email_send_logs (SENT or FAILED).
 */
export async function sendTemplateEmail(options: SendTemplateEmailOptions): Promise<void> {
  const { to, companyId, templateKey, variables, tenantId = null, metadata = null } = options;

  const company = await getCompanyForEmail(companyId);
  const template = await getTemplateByKey(templateKey);

  const usedInTemplate = new Set<string>();
  for (const t of [template.subject, template.bodyHtml, template.bodyText].filter(Boolean)) {
    getVariableNamesInTemplate(t).forEach((k) => usedInTemplate.add(k));
  }
  const filteredVariables: EmailTemplateVariables = {};
  for (const key of Object.keys(variables)) {
    if (usedInTemplate.has(key)) filteredVariables[key] = variables[key];
  }

  const allowedVars = (template.variableNames as string[] | null) || undefined;
  const subject = replaceTemplateVariables(template.subject, filteredVariables, allowedVars);
  const bodyHtml = replaceTemplateVariables(template.bodyHtml, filteredVariables, allowedVars);
  const bodyText = template.bodyText
    ? replaceTemplateVariables(template.bodyText, filteredVariables, allowedVars)
    : undefined;

  const transporter = nodemailer.createTransport({
    host: company.host,
    port: company.port,
    secure: company.secure,
    auth: company.auth,
    tls: company.tls,
  });

  try {
    await transporter.sendMail({
      from: company.from,
      to,
      subject,
      html: bodyHtml,
      text: bodyText || undefined,
    });
    logger.info('Email sent', { templateKey, to });
    await logEmailSend({
      templateKey,
      to,
      subject,
      status: 'SENT',
      tenantId,
      companyId: company.id,
      metadata,
    });
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    await logEmailSend({
      templateKey,
      to,
      subject,
      status: 'FAILED',
      errorMessage,
      tenantId,
      companyId: company.id,
      metadata,
    });
    throw err;
  } finally {
    if (typeof (transporter as { close?: () => void }).close === 'function') {
      try {
        (transporter as { close: () => void }).close();
      } catch {
        // ignore close errors
      }
    }
  }
}
