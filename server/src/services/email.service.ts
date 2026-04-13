/**
 * Email service: send template-based emails and query send logs.
 * All sends are logged to email_send_logs (SENT or FAILED).
 */
import type { EmailTemplateVariables } from './email-template.service';
import { sendTemplateEmail, type SendTemplateEmailOptions } from './email-send.service';
import prisma from '@/config/database';
import env from '@/config/env';

export { sendTemplateEmail, type SendTemplateEmailOptions };

/** Default login URL for tenant portal (used in onboarding/welcome emails). */
export function getDefaultLoginUrl(): string {
  const base = (process.env.APP_URL || env.CORS_ORIGIN || 'http://localhost:4200').replace(/\/$/, '');
  return `${base}/login`;
}

/** Reset password page URL for tenant portal (used in password_reset email). */
export function getDefaultResetPasswordUrl(token: string): string {
  const base = (process.env.APP_URL || env.CORS_ORIGIN || 'http://localhost:4200').replace(/\/$/, '');
  return `${base}/auth/reset-password?token=${encodeURIComponent(token)}`;
}

/** Get support email from first active company, or fallback. */
export async function getDefaultSupportEmail(): Promise<string> {
  const company = await (prisma as any).company?.findFirst({
    where: { isActive: true },
    orderBy: { updatedAt: 'desc' },
    select: { supportEmailId: true },
  });
  return company?.supportEmailId || 'support@example.com';
}

export type EmailSendLogOptions = {
  companyId?: string | null;
  tenantId?: string | null;
  metadata?: Record<string, unknown> | null;
};

/** Send tenant invite email (used by invite flow). */
export async function sendInviteEmail(
  to: string,
  variables: EmailTemplateVariables,
  options?: EmailSendLogOptions
): Promise<void> {
  await sendTemplateEmail({
    to,
    templateKey: 'tenant_invite',
    variables,
    companyId: options?.companyId,
    tenantId: options?.tenantId,
    metadata: options?.metadata,
  });
}

/** Send onboarding/welcome email when a new client/tenant is created or activated. */
export async function sendOnboardingEmail(
  to: string,
  variables: EmailTemplateVariables,
  options?: EmailSendLogOptions
): Promise<void> {
  await sendTemplateEmail({
    to,
    templateKey: 'onboarding_client',
    variables,
    ...options,
  });
}

/** Send when subscription is about to expire (e.g. 7 or 3 days before). */
export async function sendPlanExpiringSoonEmail(
  to: string,
  variables: EmailTemplateVariables,
  options?: EmailSendLogOptions
): Promise<void> {
  await sendTemplateEmail({
    to,
    templateKey: 'plan_expiring_soon',
    variables,
    ...options,
  });
}

/** Send when subscription has expired. */
export async function sendPlanExpiredEmail(
  to: string,
  variables: EmailTemplateVariables,
  options?: EmailSendLogOptions
): Promise<void> {
  await sendTemplateEmail({
    to,
    templateKey: 'plan_expired',
    variables,
    ...options,
  });
}

/** Send when subscription is successfully renewed. */
export async function sendPlanRenewedEmail(
  to: string,
  variables: EmailTemplateVariables,
  options?: EmailSendLogOptions
): Promise<void> {
  await sendTemplateEmail({
    to,
    templateKey: 'plan_renewed',
    variables,
    ...options,
  });
}

/** Send password reset email. */
export async function sendPasswordResetEmail(
  to: string,
  variables: EmailTemplateVariables,
  options?: EmailSendLogOptions
): Promise<void> {
  await sendTemplateEmail({
    to,
    templateKey: 'password_reset',
    variables,
    ...options,
  });
}

/** Send when subscription is cancelled. */
export async function sendSubscriptionCancelledEmail(
  to: string,
  variables: EmailTemplateVariables,
  options?: EmailSendLogOptions
): Promise<void> {
  await sendTemplateEmail({
    to,
    templateKey: 'subscription_cancelled',
    variables,
    ...options,
  });
}

/** Send when a recurring payment fails. */
export async function sendPaymentFailedEmail(
  to: string,
  variables: EmailTemplateVariables,
  options?: EmailSendLogOptions
): Promise<void> {
  await sendTemplateEmail({
    to,
    templateKey: 'payment_failed',
    variables,
    ...options,
  });
}

/** Send when trial is about to end. */
export async function sendTrialEndingSoonEmail(
  to: string,
  variables: EmailTemplateVariables,
  options?: EmailSendLogOptions
): Promise<void> {
  await sendTemplateEmail({
    to,
    templateKey: 'trial_ending_soon',
    variables,
    ...options,
  });
}

/** Send payment receipt / invoice after successful payment. */
export async function sendPaymentReceiptEmail(
  to: string,
  variables: EmailTemplateVariables,
  options?: EmailSendLogOptions
): Promise<void> {
  await sendTemplateEmail({
    to,
    templateKey: 'payment_receipt',
    variables,
    ...options,
  });
}

/** Send welcome email after signup or email verification. */
export async function sendWelcomeAfterSignupEmail(
  to: string,
  variables: EmailTemplateVariables,
  options?: EmailSendLogOptions
): Promise<void> {
  await sendTemplateEmail({
    to,
    templateKey: 'welcome_after_signup',
    variables,
    ...options,
  });
}

// ---------------------------------------------------------------------------
// Email send logs (for admin / debugging)
// ---------------------------------------------------------------------------

export interface ListEmailLogsParams {
  page?: number;
  limit?: number;
  templateKey?: string;
  to?: string;
  status?: 'SENT' | 'FAILED';
  tenantId?: string;
  companyId?: string;
}

export async function listEmailSendLogs(params: ListEmailLogsParams = {}) {
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(100, Math.max(1, params.limit ?? 20));
  const skip = (page - 1) * limit;

  const where: Record<string, unknown> = {};
  if (params.templateKey) where.templateKey = params.templateKey;
  if (params.to) where.to = { contains: params.to, mode: 'insensitive' };
  if (params.status) where.status = params.status;
  if (params.tenantId) where.tenantId = params.tenantId;
  if (params.companyId) where.companyId = params.companyId;

  const [items, total] = await Promise.all([
    (prisma as any).emailSendLog?.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: {
        tenant: { select: { id: true, name: true, slug: true } },
        company: { select: { id: true, name: true } },
      },
    }) ?? [],
    (prisma as any).emailSendLog?.count({ where }) ?? 0,
  ]);

  return { items, total, page, limit };
}
