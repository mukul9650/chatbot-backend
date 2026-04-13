import { Request, Response, NextFunction } from 'express';
import { body, param, query } from 'express-validator';
import subscriptionService from '@/services/subscription.service';
import { sendSuccess } from '@/utils/response';
import { validate } from '@/middleware/validator';
import { AdminRequest } from '@/middleware/adminAuth';

/**
 * Subscription Controller
 * Handles all subscription management endpoints for backend admin panel
 */
class SubscriptionController {
    /**
     * Get subscription for a specific tenant
     * GET /api/v1/subscriptions/tenant/:tenantId
     */
    getByTenant = [
        validate([param('tenantId').isUUID().withMessage('Valid tenant ID is required')]),
        async (req: AdminRequest, res: Response, next: NextFunction) => {
            try {
                const { tenantId } = req.params;
                const subscription = await subscriptionService.getByTenantId(tenantId);
                sendSuccess(res, subscription, 'Subscription retrieved successfully');
            } catch (error) {
                next(error);
            }
        },
    ];

    /**
     * Get subscription usage stats for a tenant
     * GET /api/v1/subscriptions/tenant/:tenantId/usage
     */
    getUsageStats = [
        validate([param('tenantId').isUUID().withMessage('Valid tenant ID is required')]),
        async (req: AdminRequest, res: Response, next: NextFunction) => {
            try {
                const { tenantId } = req.params;
                const stats = await subscriptionService.getUsageStats(tenantId);
                sendSuccess(res, stats, 'Usage statistics retrieved successfully');
            } catch (error) {
                next(error);
            }
        },
    ];

    /**
     * Get subscription history for a tenant
     * GET /api/v1/subscriptions/tenant/:tenantId/history
     */
    getHistory = [
        validate([param('tenantId').isUUID().withMessage('Valid tenant ID is required')]),
        async (req: AdminRequest, res: Response, next: NextFunction) => {
            try {
                const { tenantId } = req.params;
                const history = await subscriptionService.getHistory(tenantId);
                sendSuccess(res, history, 'Subscription history retrieved successfully');
            } catch (error) {
                next(error);
            }
        },
    ];

    /**
     * Change subscription plan for a tenant
     * PUT /api/v1/subscriptions/tenant/:tenantId/plan
     */
    changePlan = [
        validate([
            param('tenantId').isUUID().withMessage('Valid tenant ID is required'),
            body('planId').isUUID().withMessage('Valid plan ID is required'),
        ]),
        async (req: AdminRequest, res: Response, next: NextFunction) => {
            try {
                const { tenantId } = req.params;
                const { planId } = req.body;
                const subscription = await subscriptionService.changePlan(tenantId, planId);
                sendSuccess(res, subscription, 'Subscription plan changed successfully');
            } catch (error) {
                next(error);
            }
        },
    ];

    /**
     * Schedule subscription cancellation (at end of period)
     * POST /api/v1/subscriptions/tenant/:tenantId/cancel-scheduled
     */
    scheduleCancel = [
        validate([param('tenantId').isUUID().withMessage('Valid tenant ID is required')]),
        async (req: AdminRequest, res: Response, next: NextFunction) => {
            try {
                const { tenantId } = req.params;
                const subscription = await subscriptionService.scheduleCancel(tenantId);
                sendSuccess(res, subscription, 'Subscription scheduled for cancellation');
            } catch (error) {
                next(error);
            }
        },
    ];

    /**
     * Cancel subscription immediately
     * POST /api/v1/subscriptions/tenant/:tenantId/cancel-immediate
     */
    cancelImmediately = [
        validate([param('tenantId').isUUID().withMessage('Valid tenant ID is required')]),
        async (req: AdminRequest, res: Response, next: NextFunction) => {
            try {
                const { tenantId } = req.params;
                const subscription = await subscriptionService.cancelImmediately(tenantId);
                sendSuccess(res, subscription, 'Subscription cancelled immediately');
            } catch (error) {
                next(error);
            }
        },
    ];

    /**
     * Resume cancelled subscription
     * POST /api/v1/subscriptions/tenant/:tenantId/resume
     */
    resume = [
        validate([param('tenantId').isUUID().withMessage('Valid tenant ID is required')]),
        async (req: AdminRequest, res: Response, next: NextFunction) => {
            try {
                const { tenantId } = req.params;
                const subscription = await subscriptionService.resume(tenantId);
                sendSuccess(res, subscription, 'Subscription resumed successfully');
            } catch (error) {
                next(error);
            }
        },
    ];

    /**
     * Suspend subscription (admin action)
     * POST /api/v1/subscriptions/tenant/:tenantId/suspend
     */
    suspend = [
        validate([
            param('tenantId').isUUID().withMessage('Valid tenant ID is required'),
            body('reason').optional().isString(),
        ]),
        async (req: AdminRequest, res: Response, next: NextFunction) => {
            try {
                const { tenantId } = req.params;
                const { reason } = req.body;
                const subscription = await subscriptionService.suspend(tenantId, reason);
                sendSuccess(res, subscription, 'Subscription suspended successfully');
            } catch (error) {
                next(error);
            }
        },
    ];

    /**
     * Reactivate suspended subscription
     * POST /api/v1/subscriptions/tenant/:tenantId/reactivate
     */
    reactivate = [
        validate([param('tenantId').isUUID().withMessage('Valid tenant ID is required')]),
        async (req: AdminRequest, res: Response, next: NextFunction) => {
            try {
                const { tenantId } = req.params;
                const subscription = await subscriptionService.reactivate(tenantId);
                sendSuccess(res, subscription, 'Subscription reactivated successfully');
            } catch (error) {
                next(error);
            }
        },
    ];

    /**
     * List all subscriptions (admin overview)
     * GET /api/v1/subscriptions
     */
    listAll = async (req: AdminRequest, res: Response, next: NextFunction) => {
        try {
            const page = parseInt(req.query.page as string) || 1;
            const limit = parseInt(req.query.limit as string) || 10;
            const filters = {
                status: req.query.status as string,
                planId: req.query.planId as string,
                search: req.query.search as string,
            };

            const result = await subscriptionService.listAll(page, limit, filters);
            sendSuccess(res, result, 'Subscriptions retrieved successfully');
        } catch (error) {
            next(error);
        }
    };

    /**
     * Create subscription for a tenant
     * POST /api/v1/subscriptions
     */
    create = [
        validate([
            body('tenantId').isUUID().withMessage('Valid tenant ID is required'),
            body('planId').isUUID().withMessage('Valid plan ID is required'),
            body('status').optional().isIn(['ACTIVE', 'TRIAL', 'SUSPENDED', 'CANCELLED', 'EXPIRED']),
            body('trialEndsAt').optional().isISO8601(),
            body('stripeCustomerId').optional().isString(),
            body('stripeSubscriptionId').optional().isString(),
            body('razorpayCustomerId').optional().isString(),
            body('razorpaySubscriptionId').optional().isString(),
        ]),
        async (req: AdminRequest, res: Response, next: NextFunction) => {
            try {
                const data = req.body;
                const subscription = await subscriptionService.create(data);
                sendSuccess(res, subscription, 'Subscription created successfully', 201);
            } catch (error) {
                next(error);
            }
        },
    ];

    /**
     * Refresh plan snapshot for a tenant's subscription.
     * Use when admin intentionally wants to push updated plan features to an existing subscriber.
     * POST /api/v1/subscriptions/tenant/:tenantId/refresh-snapshot
     */
    refreshSnapshot = [
        validate([param('tenantId').isUUID().withMessage('Valid tenant ID is required')]),
        async (req: AdminRequest, res: Response, next: NextFunction) => {
            try {
                const { tenantId } = req.params;
                const subscription = await subscriptionService.refreshPlanSnapshot(tenantId);
                sendSuccess(res, subscription, 'Plan snapshot refreshed successfully');
            } catch (error) {
                next(error);
            }
        },
    ];

    /**
     * Update subscription
     * PUT /api/v1/subscriptions/:id
     */
    update = [
        validate([
            param('id').isUUID().withMessage('Valid subscription ID is required'),
            body('planId').optional().isUUID(),
            body('status').optional().isIn(['ACTIVE', 'TRIAL', 'SUSPENDED', 'CANCELLED', 'EXPIRED']),
            body('currentPeriodStart').optional().isISO8601(),
            body('currentPeriodEnd').optional().isISO8601(),
            body('cancelAtPeriodEnd').optional().isBoolean(),
        ]),
        async (req: AdminRequest, res: Response, next: NextFunction) => {
            try {
                const { id } = req.params;
                const data = req.body;
                const subscription = await subscriptionService.update(id, data);
                sendSuccess(res, subscription, 'Subscription updated successfully');
            } catch (error) {
                next(error);
            }
        },
    ];
}

export default new SubscriptionController();
