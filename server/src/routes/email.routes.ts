import { Router } from 'express';
import {
  sendInviteEmail,
  sendOnboardingEmailInternal,
  sendWelcomeAfterSignupEmailInternal,
  sendPaymentFailedEmailInternal,
  sendPasswordResetEmailInternal,
  sendPlanRenewedEmailInternal,
  runPlanExpiringSoonJobInternal,
  sendPaymentReceiptEmailInternal,
  listTemplates,
  getTemplateByKey,
  createTemplate,
  updateTemplate,
  listEmailLogs,
} from '@/controllers/email.controller';
import { authenticate } from '@/middleware/auth';
import { requireAdmin } from '@/middleware/adminAuth';

const router = Router();

// Internal: tenant portal server calls with X-Invite-API-Key (no JWT)
router.post('/internal/send-invite-email', sendInviteEmail);
router.post('/internal/send-onboarding-email', sendOnboardingEmailInternal);
router.post('/internal/send-welcome-after-signup-email', sendWelcomeAfterSignupEmailInternal);
router.post('/internal/send-payment-failed-email', sendPaymentFailedEmailInternal);
router.post('/internal/send-password-reset-email', sendPasswordResetEmailInternal);
router.post('/internal/send-plan-renewed-email', sendPlanRenewedEmailInternal);
router.post('/internal/run-plan-expiring-soon-job', runPlanExpiringSoonJobInternal);
router.post('/internal/send-payment-receipt-email', sendPaymentReceiptEmailInternal);

// Admin: email template master (CRUD)
router.get('/templates', authenticate, requireAdmin, listTemplates);
router.get('/templates/:key', authenticate, requireAdmin, getTemplateByKey);
router.post('/templates', authenticate, requireAdmin, createTemplate);
router.patch('/templates/:id', authenticate, requireAdmin, updateTemplate);

// Admin: email send logs (sent/failed)
router.get('/logs', authenticate, requireAdmin, listEmailLogs);

export default router;
