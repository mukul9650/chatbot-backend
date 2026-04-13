import prisma from '@/config/database';
import { NotFoundError, ValidationError, ConflictError } from '@/utils/errors';
import * as emailService from '@/services/email.service';
import { logger } from '@/utils/logger';
import { snapshotPlan, getEffectivePlan } from '@/utils/plan-snapshot';

export interface CreateSubscriptionData {
    tenantId: string;
    planId: string;
    status?: 'ACTIVE' | 'TRIAL' | 'SUSPENDED' | 'CANCELLED' | 'EXPIRED';
    currentPeriodStart?: Date;
    currentPeriodEnd?: Date;
    trialEndsAt?: Date;
    stripeCustomerId?: string;
    stripeSubscriptionId?: string;
    razorpayCustomerId?: string;
    razorpaySubscriptionId?: string;
}

export interface UpdateSubscriptionData {
    planId?: string;
    status?: 'ACTIVE' | 'TRIAL' | 'SUSPENDED' | 'CANCELLED' | 'EXPIRED';
    currentPeriodStart?: Date;
    currentPeriodEnd?: Date;
    cancelAtPeriodEnd?: boolean;
    trialEndsAt?: Date;
}

/**
 * Check if a plan is the free/trial plan (cannot be assigned if tenant already has a plan)
 */
function isTrialOrFreePlan(plan: { name: string; price: unknown }): boolean {
    const name = (plan.name || '').toLowerCase();
    const price = Number(plan.price);
    return name === 'free' || price === 0;
}

/**
 * Subscription Management Service
 * Handles all subscription-related operations for tenant subscriptions
 */
class SubscriptionService {
    /**
     * Get subscription by tenant ID
     */
    async getByTenantId(tenantId: string) {
        const subscription = await prisma.tenantSubscription.findFirst({
            where: { tenantId },
            include: {
                plan: true,
                tenant: {
                    select: {
                        id: true,
                        name: true,
                        slug: true,
                        isActive: true,
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
        });

        if (!subscription) {
            throw new NotFoundError('Subscription not found for this tenant');
        }

        return subscription;
    }

    /**
     * Get subscription by ID
     */
    async getById(id: string) {
        const subscription = await prisma.tenantSubscription.findUnique({
            where: { id },
            include: {
                plan: true,
                tenant: {
                    select: {
                        id: true,
                        name: true,
                        slug: true,
                        isActive: true,
                    },
                },
            },
        });

        if (!subscription) {
            throw new NotFoundError('Subscription not found');
        }

        return subscription;
    }

    /**
     * Create a new subscription for a tenant
     */
    async create(data: CreateSubscriptionData) {
        // Check if tenant exists
        const tenant = await prisma.tenant.findUnique({
            where: { id: data.tenantId },
        });

        if (!tenant) {
            throw new NotFoundError('Tenant not found');
        }

        // Check if plan exists
        const plan = await prisma.plan.findUnique({
            where: { id: data.planId },
        });

        if (!plan) {
            throw new NotFoundError('Plan not found');
        }

        // Check if tenant already has an active subscription
        const existingSubscription = await prisma.tenantSubscription.findFirst({
            where: {
                tenantId: data.tenantId,
                status: { in: ['ACTIVE', 'TRIAL'] },
            },
        });

        if (existingSubscription) {
            throw new ConflictError('Tenant already has an active subscription');
        }

        // Calculate period dates if not provided
        const currentPeriodStart = data.currentPeriodStart || new Date();
        const currentPeriodEnd =
            data.currentPeriodEnd ||
            new Date(currentPeriodStart.getTime() + 30 * 24 * 60 * 60 * 1000); // 30 days

        // Create subscription
        const subscription = await prisma.tenantSubscription.create({
            data: {
                tenantId: data.tenantId,
                planId: data.planId,
                status: data.status || 'TRIAL',
                currentPeriodStart,
                currentPeriodEnd,
                trialEndsAt: data.trialEndsAt,
                stripeCustomerId: data.stripeCustomerId,
                stripeSubscriptionId: data.stripeSubscriptionId,
                razorpayCustomerId: data.razorpayCustomerId,
                razorpaySubscriptionId: data.razorpaySubscriptionId,
                planSnapshot: snapshotPlan(plan) as any,
            } as any,
        });

        // History entry: subscription created (admin/service)
        await (prisma as any).tenantSubscriptionHistory.create({
            data: {
                tenantId: subscription.tenantId,
                subscriptionId: subscription.id,
                planId: subscription.planId,
                action: 'CREATED',
                metadata: {
                    source: 'SUBSCRIPTION_SERVICE',
                    planName: plan.displayName ?? plan.name,
                } as any,
            },
        });

        return subscription;
    }

    /**
     * Update subscription
     */
    async update(id: string, data: UpdateSubscriptionData) {
        let planSnapshotData: Record<string, unknown> | undefined;

        if (data.planId) {
            const plan = await prisma.plan.findUnique({
                where: { id: data.planId },
            });

            if (!plan) {
                throw new NotFoundError('Plan not found');
            }

            if (isTrialOrFreePlan(plan)) {
                throw new ValidationError(
                    'A tenant with an existing plan cannot be moved to the free or trial plan.'
                );
            }

            planSnapshotData = snapshotPlan(plan) as any;
        }

        const updatedSubscription = await prisma.tenantSubscription.update({
            where: { id },
            data: {
                ...data,
                ...(planSnapshotData && { planSnapshot: planSnapshotData as any }),
                updatedAt: new Date(),
            },
            include: {
                plan: true,
                tenant: true,
            },
        });

        return updatedSubscription;
    }

    /**
     * Change subscription plan
     * Tenant who already has a plan cannot be moved to the free/trial plan
     */
    async changePlan(tenantId: string, newPlanId: string) {
        const subscription = await this.getByTenantId(tenantId);

        // Check if new plan exists
        const newPlan = await prisma.plan.findUnique({
            where: { id: newPlanId },
        });

        if (!newPlan) {
            throw new NotFoundError('Plan not found');
        }

        // Cannot move to trial/free plan when tenant already has a subscription
        if (isTrialOrFreePlan(newPlan)) {
            throw new ValidationError(
                'A tenant with an existing plan cannot be moved to the free or trial plan. They must stay on a paid plan or contact support.'
            );
        }

        // Update subscription with new plan
        const updatedSubscription = await prisma.tenantSubscription.update({
            where: { id: subscription.id },
            data: {
                planId: newPlanId,
                status: 'ACTIVE',
                currentPeriodStart: new Date(),
                currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
                planSnapshot: snapshotPlan(newPlan) as any,
            },
            include: { plan: true },
        });

        // History entry: plan changed (admin service)
        await (prisma as any).tenantSubscriptionHistory.create({
            data: {
                tenantId,
                subscriptionId: updatedSubscription.id,
                planId: updatedSubscription.planId,
                action: 'PLAN_CHANGED',
                metadata: {
                    source: 'SUBSCRIPTION_SERVICE',
                    previousPlanId: subscription.planId,
                    newPlanId,
                    newPlanName: newPlan.displayName ?? newPlan.name,
                } as any,
            },
        });

        // Send plan_renewed email (do not block on failure)
        this.sendPlanRenewedEmail(tenantId, updatedSubscription).catch((err) => {
            logger.warn('Plan renewed email failed after changePlan', { tenantId, error: err });
        });

        return updatedSubscription;
    }

    private async sendPlanRenewedEmail(
        tenantId: string,
        subscription: { plan: { displayName?: string | null; name: string }; currentPeriodStart: Date; currentPeriodEnd: Date },
    ): Promise<void> {
        const tenant = await prisma.tenant.findUnique({
            where: { id: tenantId },
            include: { tenantUsers: { take: 1, orderBy: { joinedAt: 'asc' }, select: { email: true, name: true } } },
        });
        if (!tenant?.tenantUsers?.length) return;
        const to = tenant.tenantUsers[0].email;
        const recipientName = tenant.tenantUsers[0].name || to.split('@')[0];
        const planName = subscription.plan.displayName ?? subscription.plan.name;
        const planStartDate = subscription.currentPeriodStart.toLocaleDateString();
        const planEndDate = subscription.currentPeriodEnd.toLocaleDateString();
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
        }, { tenantId, metadata: { trigger: 'subscription_change_plan' } });
    }

    /**
     * Cancel subscription at end of billing period
     */
    async scheduleCancel(tenantId: string) {
        const subscription = await this.getByTenantId(tenantId);

        if (subscription.status === 'CANCELLED' || subscription.status === 'EXPIRED') {
            throw new ValidationError('Subscription is already cancelled or expired');
        }

        const updatedSubscription = await prisma.tenantSubscription.update({
            where: { id: subscription.id },
            data: {
                cancelAtPeriodEnd: true,
                updatedAt: new Date(),
            },
        });

        await (prisma as any).tenantSubscriptionHistory.create({
            data: {
                tenantId,
                subscriptionId: updatedSubscription.id,
                planId: updatedSubscription.planId,
                action: 'CANCEL_SCHEDULED',
                metadata: {
                    source: 'SUBSCRIPTION_SERVICE',
                } as any,
            },
        });

        const subWithPlan = await prisma.tenantSubscription.findUnique({
            where: { id: updatedSubscription.id },
            include: { plan: true },
        });
        if (subWithPlan?.plan) {
            this.sendSubscriptionCancelledEmail(tenantId, subWithPlan).catch((err) =>
                logger.warn('Subscription cancelled email failed after scheduleCancel', { tenantId, error: err })
            );
        }
        return updatedSubscription;
    }

    /**
     * Cancel subscription immediately
     */
    async cancelImmediately(tenantId: string) {
        const subscription = await this.getByTenantId(tenantId);

        if (subscription.status === 'CANCELLED' || subscription.status === 'EXPIRED') {
            throw new ValidationError('Subscription is already cancelled or expired');
        }

        const updatedSubscription = await prisma.tenantSubscription.update({
            where: { id: subscription.id },
            data: {
                status: 'CANCELLED',
                cancelledAt: new Date(),
                cancelAtPeriodEnd: false,
                updatedAt: new Date(),
            },
        });

        await (prisma as any).tenantSubscriptionHistory.create({
            data: {
                tenantId,
                subscriptionId: updatedSubscription.id,
                planId: updatedSubscription.planId,
                action: 'CANCEL_IMMEDIATE',
                metadata: {
                    source: 'SUBSCRIPTION_SERVICE',
                } as any,
            },
        });

        const subWithPlan = await prisma.tenantSubscription.findUnique({
            where: { id: updatedSubscription.id },
            include: { plan: true },
        });
        if (subWithPlan?.plan) {
            this.sendSubscriptionCancelledEmail(tenantId, subWithPlan).catch((err) =>
                logger.warn('Subscription cancelled email failed after cancelImmediately', { tenantId, error: err })
            );
        }
        return updatedSubscription;
    }

    private async sendSubscriptionCancelledEmail(
        tenantId: string,
        subscription: { plan: { displayName?: string | null; name: string }; currentPeriodEnd: Date },
    ): Promise<void> {
        const tenant = await prisma.tenant.findUnique({
            where: { id: tenantId },
            include: { tenantUsers: { take: 1, orderBy: { joinedAt: 'asc' }, select: { email: true, name: true } } },
        });
        if (!tenant?.tenantUsers?.length) return;
        const to = tenant.tenantUsers[0].email;
        const recipientName = tenant.tenantUsers[0].name || to.split('@')[0];
        const planName = subscription.plan.displayName ?? subscription.plan.name;
        const planEndDate = subscription.currentPeriodEnd.toLocaleDateString();
        const renewalUrl = emailService.getDefaultLoginUrl().replace(/\/login\/?$/, '') + '/billing';
        const supportEmail = await emailService.getDefaultSupportEmail();
        await emailService.sendSubscriptionCancelledEmail(to, {
            tenantName: tenant.name,
            recipientName,
            planName,
            planEndDate,
            renewalUrl,
            supportEmail,
        }, { tenantId, metadata: { trigger: 'subscription_cancelled' } });
    }

    /**
     * Resume a cancelled subscription
     */
    async resume(tenantId: string) {
        const subscription = await this.getByTenantId(tenantId);

        if (subscription.status !== 'CANCELLED') {
            throw new ValidationError('Only cancelled subscriptions can be resumed');
        }

        const updatedSubscription = await prisma.tenantSubscription.update({
            where: { id: subscription.id },
            data: {
                status: 'ACTIVE',
                cancelAtPeriodEnd: false,
                cancelledAt: null,
                currentPeriodStart: new Date(),
                currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
                updatedAt: new Date(),
                planSnapshot: snapshotPlan(subscription.plan) as any,
            },
        });

        // Reactivate tenant if deactivated
        await prisma.tenant.update({
            where: { id: tenantId },
            data: { isActive: true },
        });
        await (prisma as any).tenantSubscriptionHistory.create({
            data: {
                tenantId,
                subscriptionId: updatedSubscription.id,
                planId: updatedSubscription.planId,
                action: 'RESUMED',
                metadata: {
                    source: 'SUBSCRIPTION_SERVICE',
                } as any,
            },
        });

        return updatedSubscription;
    }

    /**
     * Suspend subscription (admin action - for non-payment, etc.)
     */
    async suspend(tenantId: string, reason?: string) {
        const subscription = await this.getByTenantId(tenantId);

        if (subscription.status === 'SUSPENDED') {
            throw new ValidationError('Subscription is already suspended');
        }

        const updatedSubscription = await prisma.tenantSubscription.update({
            where: { id: subscription.id },
            data: {
                status: 'SUSPENDED',
                updatedAt: new Date(),
            },
        });

        // Deactivate tenant
        await prisma.tenant.update({
            where: { id: tenantId },
            data: { isActive: false },
        });
        await (prisma as any).tenantSubscriptionHistory.create({
            data: {
                tenantId,
                subscriptionId: updatedSubscription.id,
                planId: updatedSubscription.planId,
                action: 'SUSPENDED',
                reason,
                metadata: {
                    source: 'SUBSCRIPTION_SERVICE',
                } as any,
            },
        });

        return updatedSubscription;
    }

    /**
     * Reactivate suspended subscription
     */
    async reactivate(tenantId: string) {
        const subscription = await this.getByTenantId(tenantId);

        if (subscription.status !== 'SUSPENDED') {
            throw new ValidationError('Only suspended subscriptions can be reactivated');
        }

        const updatedSubscription = await prisma.tenantSubscription.update({
            where: { id: subscription.id },
            data: {
                status: 'ACTIVE',
                updatedAt: new Date(),
            },
        });

        // Reactivate tenant
        await prisma.tenant.update({
            where: { id: tenantId },
            data: { isActive: true },
        });
        await (prisma as any).tenantSubscriptionHistory.create({
            data: {
                tenantId,
                subscriptionId: updatedSubscription.id,
                planId: updatedSubscription.planId,
                action: 'REACTIVATED',
                metadata: {
                    source: 'SUBSCRIPTION_SERVICE',
                } as any,
            },
        });

        return updatedSubscription;
    }

    /**
     * Get subscription usage statistics
     */
    async getUsageStats(tenantId: string) {
        const subscription = await this.getByTenantId(tenantId);

        const [usersCount, rolesCount, apiCallsCount] = await Promise.all([
            prisma.tenantUser.count({ where: { tenantId } }),
            (prisma as any).role.count({ where: { tenantId } }),
            Promise.resolve(0),
        ]);

        const plan = getEffectivePlan(subscription);

        return {
            subscription: {
                id: subscription.id,
                status: subscription.status,
                currentPeriodStart: subscription.currentPeriodStart,
                currentPeriodEnd: subscription.currentPeriodEnd,
            },
            plan: {
                name: plan.displayName,
                maxUsers: plan.maxUsers,
                maxStorage: plan.maxStorage,
                maxApiCallsPerMonth: plan.maxApiCallsPerMonth,
                maxConversationsPerMonth: plan.maxConversationsPerMonth,
            },
            usage: {
                users: usersCount,
                roles: rolesCount,
                apiCalls: apiCallsCount,
            },
            limits: {
                usersReached: plan.maxUsers !== -1 && usersCount >= plan.maxUsers,
                apiCallsReached: plan.maxApiCallsPerMonth !== -1 && apiCallsCount >= plan.maxApiCallsPerMonth,
            },
        };
    }

    /**
     * Re-snapshot the current live plan into the tenant's subscription.
     * Use when admin intentionally wants to grant updated plan features
     * to an existing subscriber without waiting for renewal.
     */
    async refreshPlanSnapshot(tenantId: string) {
        const subscription = await this.getByTenantId(tenantId);
        const plan = await prisma.plan.findUnique({ where: { id: subscription.planId } });
        if (!plan) {
            throw new NotFoundError('Plan not found');
        }

        const updated = await prisma.tenantSubscription.update({
            where: { id: subscription.id },
            data: { planSnapshot: snapshotPlan(plan) as any },
            include: { plan: true, tenant: { select: { id: true, name: true, slug: true, isActive: true } } },
        });

        await (prisma as any).tenantSubscriptionHistory.create({
            data: {
                tenantId,
                subscriptionId: updated.id,
                planId: updated.planId,
                action: 'SNAPSHOT_REFRESHED',
                metadata: {
                    source: 'ADMIN_MANUAL',
                } as any,
            },
        });

        return updated;
    }

    /**
     * Get subscription history for a tenant
     */
    async getHistory(tenantId: string) {
        // Get all history rows related to subscription changes
        const history = await (prisma as any).tenantSubscriptionHistory.findMany({
            where: { tenantId },
            orderBy: { createdAt: 'desc' },
            take: 50,
            include: {
                plan: true,
            },
        });

        return history;
    }

    /**
     * List all subscriptions (admin view) with pagination and filters
     */
    async listAll(page: number = 1, limit: number = 10, filters: {
        status?: string;
        planId?: string;
        search?: string;
    } = {}) {
        const skip = (page - 1) * limit;

        const where: any = {};

        if (filters.status) {
            where.status = filters.status;
        }

        if (filters.planId) {
            where.planId = filters.planId;
        }

        if (filters.search) {
            where.tenant = {
                OR: [
                    { name: { contains: filters.search, mode: 'insensitive' } },
                    { slug: { contains: filters.search, mode: 'insensitive' } },
                ],
            };
        }

        const [subscriptions, total] = await Promise.all([
            prisma.tenantSubscription.findMany({
                where,
                skip,
                take: limit,
                include: {
                    plan: true,
                    tenant: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                            isActive: true,
                        },
                    },
                },
                orderBy: { createdAt: 'desc' },
            }),
            prisma.tenantSubscription.count({ where }),
        ]);

        return {
            subscriptions,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            },
        };
    }

    /**
     * Check and expire subscriptions (run as cron job)
     */
    async checkAndExpireSubscriptions() {
        const now = new Date();

        // Find expired subscriptions
        const expiredSubscriptions = await prisma.tenantSubscription.findMany({
            where: {
                status: { in: ['ACTIVE', 'TRIAL'] },
                currentPeriodEnd: { lt: now },
            },
        });

        // Update them to EXPIRED
        const updatePromises = expiredSubscriptions.map((sub) =>
            prisma.tenantSubscription.update({
                where: { id: sub.id },
                data: {
                    status: 'EXPIRED',
                    updatedAt: now,
                },
            })
        );

        await Promise.all(updatePromises);

        // Send plan_expired email to each tenant owner (fire-and-forget)
        for (const sub of expiredSubscriptions) {
            this.sendPlanExpiredEmailForSubscription(sub.tenantId, sub.id).catch((err) =>
                logger.warn('Plan expired email failed', { tenantId: sub.tenantId, error: err })
            );
        }

        return {
            expiredCount: expiredSubscriptions.length,
            expiredSubscriptions,
        };
    }

    private async sendPlanExpiredEmailForSubscription(tenantId: string, subscriptionId: string): Promise<void> {
        const subscription = await prisma.tenantSubscription.findUnique({
            where: { id: subscriptionId },
            include: { plan: true },
        });
        if (!subscription?.plan) return;
        const tenant = await prisma.tenant.findUnique({
            where: { id: tenantId },
            include: { tenantUsers: { take: 1, orderBy: { joinedAt: 'asc' }, select: { email: true, name: true } } },
        });
        if (!tenant?.tenantUsers?.length) return;
        const to = tenant.tenantUsers[0].email;
        const recipientName = tenant.tenantUsers[0].name || to.split('@')[0];
        const planName = subscription.plan.displayName ?? subscription.plan.name;
        const planEndDate = subscription.currentPeriodEnd.toLocaleDateString();
        const renewalUrl = emailService.getDefaultLoginUrl().replace(/\/login\/?$/, '') + '/billing';
        const supportEmail = await emailService.getDefaultSupportEmail();
        await emailService.sendPlanExpiredEmail(to, {
            tenantName: tenant.name,
            recipientName,
            planName,
            planEndDate,
            renewalUrl,
            supportEmail,
        }, { tenantId, metadata: { trigger: 'subscription_expired_job' } });
    }

    /**
     * Send plan_expiring_soon to tenants whose subscription ends in the next 7 days (run daily).
     */
    async sendPlanExpiringSoonEmails(): Promise<{ sent: number }> {
        const now = new Date();
        const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
        const subscriptions = await prisma.tenantSubscription.findMany({
            where: {
                status: 'ACTIVE',
                currentPeriodEnd: { gte: now, lte: in7Days },
            },
            include: { plan: true },
        });
        let sent = 0;
        for (const sub of subscriptions) {
            try {
                const tenant = await prisma.tenant.findUnique({
                    where: { id: sub.tenantId },
                    include: { tenantUsers: { take: 1, orderBy: { joinedAt: 'asc' }, select: { email: true, name: true } } },
                });
                if (!tenant?.tenantUsers?.length) continue;
                const to = tenant.tenantUsers[0].email;
                const recipientName = tenant.tenantUsers[0].name || to.split('@')[0];
                const planName = sub.plan.displayName ?? sub.plan.name;
                const planEndDate = sub.currentPeriodEnd.toLocaleDateString();
                const daysLeft = Math.max(1, Math.ceil((sub.currentPeriodEnd.getTime() - now.getTime()) / (24 * 60 * 60 * 1000)));
                const renewalUrl = emailService.getDefaultLoginUrl().replace(/\/login\/?$/, '') + '/billing';
                const supportEmail = await emailService.getDefaultSupportEmail();
                await emailService.sendPlanExpiringSoonEmail(to, {
                    tenantName: tenant.name,
                    recipientName,
                    planName,
                    planEndDate,
                    daysLeft: String(daysLeft),
                    renewalUrl,
                    supportEmail,
                }, { tenantId: sub.tenantId, metadata: { trigger: 'plan_expiring_soon_job' } });
                sent++;
            } catch (err) {
                logger.warn('Plan expiring soon email failed', { tenantId: sub.tenantId, error: err });
            }
        }
        return { sent };
    }

    /**
     * Send trial_ending_soon to tenants on TRIAL whose trialEndsAt is in the next 7 days (run daily).
     */
    async sendTrialEndingSoonEmails(): Promise<{ sent: number }> {
        const now = new Date();
        const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
        const subscriptions = await prisma.tenantSubscription.findMany({
            where: {
                status: 'TRIAL',
                trialEndsAt: { not: null, gte: now, lte: in7Days },
            },
            include: { plan: true },
        });
        let sent = 0;
        for (const sub of subscriptions) {
            const trialEndsAt = sub.trialEndsAt;
            if (!trialEndsAt) continue;
            try {
                const tenant = await prisma.tenant.findUnique({
                    where: { id: sub.tenantId },
                    include: { tenantUsers: { take: 1, orderBy: { joinedAt: 'asc' }, select: { email: true, name: true } } },
                });
                if (!tenant?.tenantUsers?.length) continue;
                const to = tenant.tenantUsers[0].email;
                const recipientName = tenant.tenantUsers[0].name || to.split('@')[0];
                const trialEndDate = trialEndsAt.toLocaleDateString();
                const daysLeft = Math.max(1, Math.ceil((trialEndsAt.getTime() - now.getTime()) / (24 * 60 * 60 * 1000)));
                const upgradeUrl = emailService.getDefaultLoginUrl().replace(/\/login\/?$/, '') + '/billing';
                const supportEmail = await emailService.getDefaultSupportEmail();
                await emailService.sendTrialEndingSoonEmail(to, {
                    tenantName: tenant.name,
                    recipientName,
                    trialEndDate,
                    daysLeft: String(daysLeft),
                    upgradeUrl,
                    supportEmail,
                }, { tenantId: sub.tenantId, metadata: { trigger: 'trial_ending_soon_job' } });
                sent++;
            } catch (err) {
                logger.warn('Trial ending soon email failed', { tenantId: sub.tenantId, error: err });
            }
        }
        return { sent };
    }
}

export default new SubscriptionService();
