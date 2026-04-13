import { Request, Response, NextFunction } from 'express';
import { body, param, query } from 'express-validator';
import { sendSuccess } from '@/utils/response';
import { validate } from '@/middleware/validator';
import env from '@/config/env';
import { UnauthorizedError, BadRequestError } from '@/utils/errors';
import prisma from '@/config/database';
import * as emailSendService from '@/services/email-send.service';
import * as emailTemplateService from '@/services/email-template.service';
import * as emailService from '@/services/email.service';
import subscriptionService from '@/services/subscription.service';
import { logger } from '@/utils/logger';

/**
 * Middleware: require X-Invite-API-Key header to match INVITE_EMAIL_API_KEY.
 * Used for internal call from tenant portal server.
 * Trims values so .env or header whitespace does not break the match.
 */
export function requireInviteEmailApiKey(req: Request, _res: Response, next: NextFunction) {
  const raw = req.headers['x-invite-api-key'];
  const key = typeof raw === 'string' ? raw.trim() : '';
  const expected = (env.INVITE_EMAIL_API_KEY || '').trim();
  if (!expected || key !== expected) {
    next(new UnauthorizedError('Invalid or missing invite API key'));
    return;
  }
  next();
}

/**
 * POST /api/v1/internal/send-invite-email
 * Body: { to, inviteLink, tenantName, inviterName, roleName, expiryDays, planStartDate?, planEndDate?, daysLeft? }
 * Header: X-Invite-API-Key (must match INVITE_EMAIL_API_KEY)
 * Plan variables are replaced in the template when provided.
 */
export const sendInviteEmail = [
  requireInviteEmailApiKey,
  validate([
    body('to').isEmail().withMessage('Valid email is required'),
    body('inviteLink').isURL({ require_tld: false }).withMessage('Valid invite link is required'),
    body('tenantName').notEmpty().withMessage('tenantName is required'),
    body('inviterName').notEmpty().withMessage('inviterName is required'),
    body('roleName').notEmpty().withMessage('roleName is required'),
    body('expiryDays').optional().isInt({ min: 1 }).withMessage('expiryDays must be a positive integer'),
    body('planStartDate').optional().isString(),
    body('planEndDate').optional().isString(),
    body('daysLeft').optional().isString(),
    body('tenantId').optional().isUUID(),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const {
        to,
        inviteLink,
        tenantName,
        inviterName,
        roleName,
        expiryDays = 7,
        planStartDate,
        planEndDate,
        daysLeft,
        tenantId: bodyTenantId,
      } = req.body;
      // Prefer tenantId from body; fallback: resolve by tenantName for logging (best-effort)
      let tenantIdForLog: string | null = bodyTenantId ?? null;
      if (!tenantIdForLog && tenantName && typeof tenantName === 'string') {
        const t = await prisma.tenant.findFirst({
          where: { name: { equals: tenantName, mode: 'insensitive' } },
          select: { id: true },
        });
        if (t) tenantIdForLog = t.id;
      }
      const variables: Record<string, string> = {
        inviteLink,
        recipientEmail: to,
        tenantName,
        inviterName,
        roleName,
        expiryDays: String(expiryDays),
      };
      if (planStartDate != null && String(planStartDate).trim() !== '') variables.planStartDate = String(planStartDate).trim();
      if (planEndDate != null && String(planEndDate).trim() !== '') variables.planEndDate = String(planEndDate).trim();
      if (daysLeft != null && String(daysLeft).trim() !== '') variables.daysLeft = String(daysLeft).trim();
      await emailSendService.sendTemplateEmail({
        to,
        templateKey: 'tenant_invite',
        variables,
        tenantId: tenantIdForLog,
        metadata: { source: 'send-invite-email' },
      });
      sendSuccess(res, { sent: true }, 'Invite email sent');
    } catch (e) {
      if (e instanceof BadRequestError) {
        logger.warn('Send invite email failed (400)', { path: req.path, reason: e.message });
      }
      next(e);
    }
  },
];

/**
 * POST /api/v1/email/internal/send-onboarding-email
 * Body: { tenantId }
 * Sends onboarding_client to the tenant's first user. Called by tenant portal after register.
 */
export const sendOnboardingEmailInternal = [
  requireInviteEmailApiKey,
  validate([body('tenantId').isUUID().withMessage('Valid tenantId is required')]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { tenantId } = req.body;
      const tenant = await prisma.tenant.findUnique({
        where: { id: tenantId },
        include: {
          tenantUsers: { take: 1, orderBy: { joinedAt: 'asc' }, select: { email: true, name: true } },
          subscriptions: { take: 1, orderBy: { createdAt: 'desc' }, include: { plan: true } },
        },
      });
      if (!tenant?.tenantUsers?.length) {
        throw new BadRequestError('Tenant or owner user not found');
      }
      const sub = tenant.subscriptions?.[0];
      const planName = sub?.plan?.displayName ?? sub?.plan?.name ?? 'Free';
      const planStartDate = sub?.currentPeriodStart?.toLocaleDateString() ?? '';
      const planEndDate = sub?.currentPeriodEnd?.toLocaleDateString() ?? '';
      const to = tenant.tenantUsers[0].email;
      const recipientName = tenant.tenantUsers[0].name || to.split('@')[0];
      const loginUrl = emailService.getDefaultLoginUrl();
      const supportEmail = await emailService.getDefaultSupportEmail();
      await emailService.sendOnboardingEmail(to, {
        tenantName: tenant.name,
        recipientName,
        planName,
        planStartDate,
        planEndDate,
        loginUrl,
        supportEmail,
      }, { tenantId, metadata: { source: 'tenant_portal_register' } });
      sendSuccess(res, { sent: true }, 'Onboarding email sent');
    } catch (e) {
      if (e instanceof BadRequestError) {
        logger.warn('Send onboarding email failed', { path: req.path, reason: (e as Error).message });
      }
      next(e);
    }
  },
];

/**
 * POST /api/v1/email/internal/send-welcome-after-signup-email
 * Body: { tenantId, tenantUserId } (tenantUserId = user who just logged in; we send welcome to that user)
 * Sends welcome_after_signup. Called by tenant portal on first login.
 */
export const sendWelcomeAfterSignupEmailInternal = [
  requireInviteEmailApiKey,
  validate([
    body('tenantId').isUUID().withMessage('Valid tenantId is required'),
    body('tenantUserId').isUUID().withMessage('tenantUserId is required'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { tenantId, tenantUserId } = req.body;
      const tenant = await prisma.tenant.findUnique({
        where: { id: tenantId },
        select: { name: true },
      });
      const user = await prisma.tenantUser.findFirst({
        where: { id: tenantUserId, tenantId },
        select: { email: true, name: true },
      });
      if (!tenant || !user) {
        throw new BadRequestError('Tenant or user not found');
      }
      const to = user.email;
      const recipientName = user.name || to.split('@')[0];
      const loginUrl = emailService.getDefaultLoginUrl();
      const supportEmail = await emailService.getDefaultSupportEmail();
      await emailService.sendWelcomeAfterSignupEmail(to, {
        tenantName: tenant.name,
        recipientName,
        loginUrl,
        supportEmail,
      }, { tenantId, metadata: { source: 'tenant_portal_first_login' } });
      sendSuccess(res, { sent: true }, 'Welcome email sent');
    } catch (e) {
      if (e instanceof BadRequestError) {
        logger.warn('Send welcome email failed', { path: req.path, reason: (e as Error).message });
      }
      next(e);
    }
  },
];

/**
 * POST /api/v1/email/internal/send-payment-failed-email
 * Body: { tenantId }
 * Sends payment_failed to tenant owner. Called by tenant portal webhook on payment.failed.
 */
export const sendPaymentFailedEmailInternal = [
  requireInviteEmailApiKey,
  validate([body('tenantId').isUUID().withMessage('Valid tenantId is required')]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { tenantId } = req.body;
      const tenant = await prisma.tenant.findUnique({
        where: { id: tenantId },
        include: {
          tenantUsers: { take: 1, orderBy: { joinedAt: 'asc' }, select: { email: true, name: true } },
          subscriptions: { take: 1, orderBy: { createdAt: 'desc' }, include: { plan: true } },
        },
      });
      if (!tenant?.tenantUsers?.length) {
        throw new BadRequestError('Tenant or owner user not found');
      }
      const sub = tenant.subscriptions?.[0];
      const planName = sub?.plan?.displayName ?? sub?.plan?.name ?? 'Subscription';
      const to = tenant.tenantUsers[0].email;
      const recipientName = tenant.tenantUsers[0].name || to.split('@')[0];
      const updatePaymentUrl = `${emailService.getDefaultLoginUrl().replace(/\/login$/, '')}/billing`;
      const supportEmail = await emailService.getDefaultSupportEmail();
      await emailService.sendPaymentFailedEmail(to, {
        tenantName: tenant.name,
        recipientName,
        planName,
        updatePaymentUrl,
        supportEmail,
      }, { tenantId, metadata: { source: 'payment_failed_webhook' } });
      sendSuccess(res, { sent: true }, 'Payment failed email sent');
    } catch (e) {
      if (e instanceof BadRequestError) {
        logger.warn('Send payment failed email failed', { path: req.path, reason: (e as Error).message });
      }
      next(e);
    }
  },
];

/**
 * POST /api/v1/email/internal/send-password-reset-email
 * Body: { to, resetLink }
 * Header: X-Invite-API-Key (same as invite email)
 * Sends password_reset template using company SMTP. Called by tenant portal forgot-password.
 */
export const sendPasswordResetEmailInternal = [
  requireInviteEmailApiKey,
  validate([
    body('to').isEmail().withMessage('Valid email is required'),
    body('resetLink').notEmpty().withMessage('resetLink is required'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { to, resetLink } = req.body;
      const email = (to as string).toLowerCase().trim();
      const tenantUser = await prisma.tenantUser.findFirst({
        where: { email, isActive: true, tenant: { isActive: true } },
        select: { id: true, name: true, email: true, tenantId: true, tenant: { select: { name: true } } },
      });
      if (!tenantUser) {
        throw new BadRequestError('User not found');
      }
      const supportEmail = await emailService.getDefaultSupportEmail();
      await emailService.sendPasswordResetEmail(tenantUser.email, {
        tenantName: tenantUser.tenant.name,
        recipientName: tenantUser.name || tenantUser.email.split('@')[0],
        resetLink,
        expiresAt: '1 hour',
        supportEmail,
      }, { tenantId: tenantUser.tenantId, metadata: { source: 'tenant_portal_forgot_password' } });
      sendSuccess(res, { sent: true }, 'Password reset email sent');
    } catch (e) {
      if (e instanceof BadRequestError) {
        logger.warn('Send password reset email failed', { path: req.path, reason: (e as Error).message });
      }
      next(e);
    }
  },
];

/**
 * POST /api/v1/email/internal/send-plan-renewed-email
 * Body: { tenantId }
 * Header: X-Invite-API-Key (same as invite email)
 * Sends plan_renewed template to the tenant's first user (owner). Called by tenant portal after plan change.
 */
export const sendPlanRenewedEmailInternal = [
  requireInviteEmailApiKey,
  validate([body('tenantId').isUUID().withMessage('Valid tenantId is required')]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { tenantId } = req.body;
      const tenant = await prisma.tenant.findUnique({
        where: { id: tenantId },
        include: {
          tenantUsers: { take: 1, orderBy: { joinedAt: 'asc' }, select: { email: true, name: true } },
          subscriptions: { take: 1, orderBy: { createdAt: 'desc' }, include: { plan: true } },
        },
      });
      if (!tenant?.tenantUsers?.length) {
        throw new BadRequestError('Tenant or owner user not found');
      }
      const sub = tenant.subscriptions?.[0];
      if (!sub?.plan) {
        throw new BadRequestError('No active subscription found for tenant');
      }
      const to = tenant.tenantUsers[0].email;
      const recipientName = tenant.tenantUsers[0].name || to.split('@')[0];
      const planName = sub.plan.displayName ?? sub.plan.name;
      const planStartDate = sub.currentPeriodStart.toLocaleDateString();
      const planEndDate = sub.currentPeriodEnd.toLocaleDateString();
      const loginUrl = emailService.getDefaultLoginUrl();
      const supportEmail = await emailService.getDefaultSupportEmail();
      await emailService.sendPlanRenewedEmail(to, {
        tenantName: tenant.name,
        recipientName,
        planName,
        planStartDate,
        planEndDate,
        loginUrl,
        supportEmail,
      }, { tenantId, metadata: { source: 'tenant_portal_change_plan' } });
      sendSuccess(res, { sent: true }, 'Plan renewed email sent');
    } catch (e) {
      if (e instanceof BadRequestError) {
        logger.warn('Send plan renewed email failed', { path: req.path, reason: (e as Error).message });
      }
      next(e);
    }
  },
];

/**
 * POST /api/v1/email/internal/run-plan-expiring-soon-job
 * No body. Header: X-Invite-API-Key.
 * Runs plan-expiring-soon and trial-ending-soon email job; returns { sent }.
 * Called by tenant portal cron so one place can trigger the job.
 */
export const runPlanExpiringSoonJobInternal = [
  requireInviteEmailApiKey,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await subscriptionService.sendPlanExpiringSoonEmails();
      sendSuccess(res, { sent: result.sent }, 'Plan expiring soon job completed');
    } catch (e) {
      next(e);
    }
  },
];

/**
 * POST /api/v1/email/internal/send-payment-receipt-email
 * Body: { tenantId, amountFormatted, planName, paidAt }
 * Header: X-Invite-API-Key.
 * Sends payment_receipt template to tenant owner. Called by tenant portal after payment success.
 */
export const sendPaymentReceiptEmailInternal = [
  requireInviteEmailApiKey,
  validate([
    body('tenantId').isUUID().withMessage('Valid tenantId is required'),
    body('amountFormatted').notEmpty().withMessage('amountFormatted is required'),
    body('planName').notEmpty().withMessage('planName is required'),
    body('paidAt').notEmpty().withMessage('paidAt is required'),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { tenantId, amountFormatted, planName, paidAt } = req.body;
      const tenant = await prisma.tenant.findUnique({
        where: { id: tenantId },
        include: { tenantUsers: { take: 1, orderBy: { joinedAt: 'asc' }, select: { email: true, name: true } } },
      });
      if (!tenant?.tenantUsers?.length) {
        throw new BadRequestError('Tenant or owner user not found');
      }
      const to = tenant.tenantUsers[0].email;
      const recipientName = tenant.tenantUsers[0].name || to.split('@')[0];
      const billingUrl = emailService.getDefaultLoginUrl().replace(/\/login\/?$/, '') + '/billing';
      const supportEmail = await emailService.getDefaultSupportEmail();
      await emailService.sendPaymentReceiptEmail(to, {
        tenantName: tenant.name,
        recipientName,
        amountFormatted,
        planName,
        paidAt,
        billingUrl,
        supportEmail,
      }, { tenantId, metadata: { source: 'tenant_portal_payment_success' } });
      sendSuccess(res, { sent: true }, 'Payment receipt email sent');
    } catch (e) {
      if (e instanceof BadRequestError) {
        logger.warn('Send payment receipt email failed', { path: req.path, reason: (e as Error).message });
      }
      next(e);
    }
  },
];

/**
 * GET /api/v1/email-templates - list (admin)
 */
export const listTemplates = [
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const page = Number(req.query.page) || 1;
      const limit = Math.min(Number(req.query.limit) || 50, 100);
      const result = await emailTemplateService.listTemplates(page, limit);
      sendSuccess(res, result, 'Templates retrieved');
    } catch (e) {
      next(e);
    }
  },
];

/**
 * GET /api/v1/email-templates/:key - get by key (admin)
 */
export const getTemplateByKey = [
  validate([param('key').notEmpty()]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const template = await emailTemplateService.getTemplateByKey(req.params.key);
      sendSuccess(res, template, 'Template retrieved');
    } catch (e) {
      next(e);
    }
  },
];

/**
 * POST /api/v1/email-templates - create (admin)
 */
export const createTemplate = [
  validate([
    body('key').notEmpty().withMessage('key is required'),
    body('name').notEmpty().withMessage('name is required'),
    body('subject').notEmpty().withMessage('subject is required'),
    body('bodyHtml').notEmpty().withMessage('bodyHtml is required'),
    body('bodyText').optional(),
    body('description').optional(),
    body('variableNames').optional().isArray(),
    body('isActive').optional().isBoolean(),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const template = await emailTemplateService.createTemplate(req.body);
      sendSuccess(res, template, 'Template created', 201);
    } catch (e) {
      next(e);
    }
  },
];

/**
 * PATCH /api/v1/email-templates/:id - update (admin)
 */
export const updateTemplate = [
  validate([
    param('id').isUUID(),
    body('name').optional().notEmpty(),
    body('subject').optional().notEmpty(),
    body('bodyHtml').optional().notEmpty(),
    body('bodyText').optional(),
    body('description').optional(),
    body('variableNames').optional().isArray(),
    body('isActive').optional().isBoolean(),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const template = await emailTemplateService.updateTemplate(req.params.id, req.body);
      sendSuccess(res, template, 'Template updated');
    } catch (e) {
      next(e);
    }
  },
];

/**
 * GET /api/v1/email/logs - list email send logs (admin)
 * Query: page, limit, templateKey, to, status (SENT|FAILED), tenantId, companyId
 */
export const listEmailLogs = [
  validate([
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('templateKey').optional().isString(),
    query('to').optional().isString(),
    query('status').optional().isIn(['SENT', 'FAILED']),
    query('tenantId').optional().isUUID(),
    query('companyId').optional().isUUID(),
  ]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const page = req.query.page ? Number(req.query.page) : undefined;
      const limit = req.query.limit ? Number(req.query.limit) : undefined;
      const result = await emailService.listEmailSendLogs({
        page,
        limit,
        templateKey: req.query.templateKey as string | undefined,
        to: req.query.to as string | undefined,
        status: req.query.status as 'SENT' | 'FAILED' | undefined,
        tenantId: req.query.tenantId as string | undefined,
        companyId: req.query.companyId as string | undefined,
      });
      sendSuccess(res, result, 'Email logs retrieved');
    } catch (e) {
      next(e);
    }
  },
];
