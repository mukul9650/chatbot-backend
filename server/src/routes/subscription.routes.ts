import { Router } from 'express';
import subscriptionController from '@/controllers/subscription.controller';
import { authenticate } from '@/middleware/auth';
import { requireAdmin, requireAdminPermission } from '@/middleware/adminAuth';

const router = Router();

/**
 * Subscription Management Routes (Admin Only)
 * All routes require admin authentication and appropriate permissions
 */

// List all subscriptions (admin overview)
router.get(
    '/',
    authenticate,
    requireAdmin,
    requireAdminPermission('subscription', 'view'),
    subscriptionController.listAll
);

// Create subscription
router.post(
    '/',
    authenticate,
    requireAdmin,
    requireAdminPermission('subscription', 'create'),
    subscriptionController.create
);

// Update subscription by ID
router.put(
    '/:id',
    authenticate,
    requireAdmin,
    requireAdminPermission('subscription', 'edit'),
    subscriptionController.update
);

// Get subscription for specific tenant
router.get(
    '/tenant/:tenantId',
    authenticate,
    requireAdmin,
    requireAdminPermission('subscription', 'view'),
    subscriptionController.getByTenant
);

// Get usage statistics for tenant subscription
router.get(
    '/tenant/:tenantId/usage',
    authenticate,
    requireAdmin,
    requireAdminPermission('subscription', 'view'),
    subscriptionController.getUsageStats
);

// Get subscription history for tenant
router.get(
    '/tenant/:tenantId/history',
    authenticate,
    requireAdmin,
    requireAdminPermission('subscription', 'view'),
    subscriptionController.getHistory
);

// Change subscription plan for tenant
router.put(
    '/tenant/:tenantId/plan',
    authenticate,
    requireAdmin,
    requireAdminPermission('subscription', 'edit'),
    subscriptionController.changePlan
);

// Schedule cancellation (at end of period)
router.post(
    '/tenant/:tenantId/cancel-scheduled',
    authenticate,
    requireAdmin,
    requireAdminPermission('subscription', 'edit'),
    subscriptionController.scheduleCancel
);

// Cancel immediately
router.post(
    '/tenant/:tenantId/cancel-immediate',
    authenticate,
    requireAdmin,
    requireAdminPermission('subscription', 'delete'),
    subscriptionController.cancelImmediately
);

// Resume cancelled subscription
router.post(
    '/tenant/:tenantId/resume',
    authenticate,
    requireAdmin,
    requireAdminPermission('subscription', 'edit'),
    subscriptionController.resume
);

// Suspend subscription (admin action)
router.post(
    '/tenant/:tenantId/suspend',
    authenticate,
    requireAdmin,
    requireAdminPermission('subscription', 'edit'),
    subscriptionController.suspend
);

// Reactivate suspended subscription
router.post(
    '/tenant/:tenantId/reactivate',
    authenticate,
    requireAdmin,
    requireAdminPermission('subscription', 'edit'),
    subscriptionController.reactivate
);

// Refresh plan snapshot (push current plan features to existing subscriber)
router.post(
    '/tenant/:tenantId/refresh-snapshot',
    authenticate,
    requireAdmin,
    requireAdminPermission('subscription', 'edit'),
    subscriptionController.refreshSnapshot
);

export default router;
