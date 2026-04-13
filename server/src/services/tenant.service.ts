import prisma from '@/config/database';
import { NotFoundError, ConflictError, ValidationError } from '@/utils/errors';
import * as emailService from '@/services/email.service';
import { logger } from '@/utils/logger';

export interface UpdateTenantData {
    name?: string;
    slug?: string;
    settings?: any;
    isActive?: boolean;
}

class TenantService {
    /**
     * Get tenant by ID
     */
    async getTenantById(id: string) {
        const tenant = await (prisma as any).tenant.findUnique({
            where: { id },
            include: {
                tenantUsers: {
                    select: {
                        id: true,
                        email: true,
                        name: true,
                        avatar: true,
                        userRoles: {
                            include: {
                                role: true
                            }
                        }
                    }
                },
                subscriptions: {
                    include: {
                        plan: true
                    },
                    orderBy: { createdAt: 'desc' },
                    take: 1
                },
                roles: {
                    include: {
                        _count: {
                            select: { userRoles: true }
                        }
                    }
                },
                invitations: {
                    include: {
                        backendRole: true
                    }
                },
                auditLogs: {
                    include: {
                        tenantUser: {
                            select: {
                                name: true
                            }
                        }
                    },
                    orderBy: { createdAt: 'desc' },
                    take: 50
                }
            }
        });

        if (!tenant) {
            throw new NotFoundError('Tenant not found');
        }

        return tenant;
    }

    /**
     * Update tenant details
     */
    async updateTenant(id: string, data: UpdateTenantData) {
        // Check if tenant exists
        const existingTenant = await this.getTenantById(id);

        // If slug is being updated, check for uniqueness
        if (data.slug) {
            const slugExists = await prisma.tenant.findFirst({
                where: {
                    slug: data.slug,
                    id: { not: id },
                },
            });

            if (slugExists) {
                throw new ConflictError('Tenant slug is already in use');
            }
        }

        // Get current settings to merge
        const currentSettings = (existingTenant.settings as Record<string, unknown>) || {};
        
        // Ensure default theme and features are always present
        const defaultSettings = {
            theme: 'default',
            features: {},
        };
        
        // Merge settings if provided, preserving theme and features
        let finalSettings: Record<string, any> = {
            ...defaultSettings,
            ...currentSettings,
        };
        
        if (data.settings) {
            finalSettings = {
                ...defaultSettings,
                ...currentSettings,
                ...(data.settings as Record<string, unknown>),
                // Ensure theme and features are preserved from current settings if not in new settings
                theme: (data.settings as Record<string, unknown>).theme ?? currentSettings.theme ?? defaultSettings.theme,
                features: (data.settings as Record<string, unknown>).features ?? currentSettings.features ?? defaultSettings.features,
            } as Record<string, any>;
        }

        // Validate mandatory fields after merge
        const errors: string[] = [];

        // Validate mandatory organization contact fields
        if (!finalSettings.contactEmail || typeof finalSettings.contactEmail !== 'string' || finalSettings.contactEmail.trim() === '') {
            errors.push('Organization contact email is required');
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(finalSettings.contactEmail)) {
            errors.push('Organization contact email must be a valid email address');
        }

        if (!finalSettings.phone || typeof finalSettings.phone !== 'string' || finalSettings.phone.trim() === '') {
            errors.push('Phone number is required');
        } else {
            const phoneLength = finalSettings.phone.trim().length;
            if (phoneLength < 10 || phoneLength > 16) {
                errors.push('Phone number must be between 10 and 16 characters');
            }
        }

        if (!finalSettings.address || typeof finalSettings.address !== 'string' || finalSettings.address.trim() === '') {
            errors.push('Primary address is required');
        }

        // Validate mandatory billing fields
        if (!finalSettings.billing || typeof finalSettings.billing !== 'object') {
            errors.push('Billing information is required');
        } else {
            const billing = finalSettings.billing as Record<string, any>;
            if (!billing.billingEmail || typeof billing.billingEmail !== 'string' || billing.billingEmail.trim() === '') {
                errors.push('Billing email address is required');
            } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(billing.billingEmail)) {
                errors.push('Billing email must be a valid email address');
            }

            // Tax ID is optional, but if provided, must be 10-15 digits
            if (billing.taxId) {
                if (typeof billing.taxId !== 'string') {
                    errors.push('Tax ID must be a string');
                } else {
                    // Remove non-digit characters for validation
                    const digitsOnly = billing.taxId.replace(/\D/g, '');
                    if (digitsOnly.length < 10 || digitsOnly.length > 15) {
                        errors.push('Tax ID must be 10 to 15 digits');
                    }
                }
            }
        }

        if (errors.length > 0) {
            throw new ValidationError(errors.join('; '));
        }

        // Build update data with merged settings
        const updateData: any = { ...data };
        if (data.settings) {
            updateData.settings = finalSettings;
        }

        const updatedTenant = await prisma.tenant.update({
            where: { id },
            data: updateData,
        });

        return updatedTenant;
    }

    /**
     * List all tenants (for admin) with pagination.
     * @param status optional: active = isActive true, inactive = isActive false, else all
     */
    async listTenants(page: number = 1, limit: number = 10, status?: 'active' | 'inactive') {
        const skip = (page - 1) * limit;
        const where =
            status === 'active' ? { isActive: true } : status === 'inactive' ? { isActive: false } : {};

        const [tenants, total] = await Promise.all([
            (prisma as any).tenant.findMany({
                where,
                skip,
                take: limit,
                include: {
                    tenantUsers: {
                        select: {
                            id: true,
                            email: true,
                            name: true
                        }
                    }
                },
                orderBy: { createdAt: 'desc' },
            }),
            prisma.tenant.count({ where })
        ]);

        return {
            tenants,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            }
        };
    }

    /**
     * Get paginated users for a tenant
     */
    async getTenantUsers(tenantId: string, page: number = 1, limit: number = 10) {
        const skip = (page - 1) * limit;

        const [users, total] = await Promise.all([
            (prisma as any).tenantUser.findMany({
                where: { tenantId },
                skip,
                take: limit,
                select: {
                    id: true,
                    email: true,
                    name: true,
                    avatar: true,
                    joinedAt: true,
                    isActive: true,
                    userRoles: {
                        include: {
                            role: true,
                        }
                    }
                },
                orderBy: { joinedAt: 'desc' }
            }),
            prisma.tenantUser.count({ where: { tenantId } })
        ]);

        return {
            users,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            }
        };
    }

    /**
     * Get paginated roles for a tenant
     */
    async getTenantRoles(tenantId: string, page: number = 1, limit: number = 10) {
        const skip = (page - 1) * limit;

        const [roles, total] = await Promise.all([
            (prisma as any).role.findMany({
                where: { tenantId },
                skip,
                take: limit,
                include: {
                    _count: {
                        select: { userRoles: true }
                    }
                },
                orderBy: { createdAt: 'desc' }
            }),
            (prisma as any).role.count({ where: { tenantId } })
        ]);

        return {
            roles,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            }
        };
    }

    /**
     * Get paginated invitations for a tenant
     */
    async getTenantInvitations(tenantId: string, page: number = 1, limit: number = 10) {
        const skip = (page - 1) * limit;

        const [invitations, total] = await Promise.all([
            (prisma as any).invitation.findMany({
                where: { tenantId },
                skip,
                take: limit,
                include: {
                    backendRole: true
                },
                orderBy: { createdAt: 'desc' }
            }),
            prisma.invitation.count({ where: { tenantId } })
        ]);

        return {
            invitations,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            }
        };
    }

    /**
     * Get paginated audit logs for a tenant
     */
    async getTenantAuditLogs(tenantId: string, page: number = 1, limit: number = 10) {
        const skip = (page - 1) * limit;

        const [auditLogs, total] = await Promise.all([
            prisma.auditLog.findMany({
                where: { tenantId },
                skip,
                take: limit,
                include: {
                    tenantUser: {
                        select: {
                            name: true
                        }
                    }
                },
                orderBy: { createdAt: 'desc' }
            }),
            prisma.auditLog.count({ where: { tenantId } })
        ]);

        return {
            auditLogs,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            }
        };
    }

    /**
     * Update tenant subscription plan (admin action)
     * - Creates or updates tenant_subscriptions
     * - Appends an entry into tenant_subscriptions_history
     * - Enforces: once tenant has a non-free plan, they cannot move back to free/trial
     */
    async updateTenantPlan(id: string, planName: string) {
        await this.getTenantById(id);

        const plan = await prisma.plan.findUnique({
            where: { name: planName as any }
        });

        if (!plan) {
            throw new NotFoundError('Plan not found');
        }

        // Find existing subscription (any status)
        const existingSubscription = await prisma.tenantSubscription.findFirst({
            where: { tenantId: id }
        });

        const isFreeOrTrial = (p: { name: string; price: any }) =>
            p.name.toLowerCase() === 'free' || Number(p.price) === 0;

        // Business rule:
        // Once tenant has a non-free plan, they cannot go back to free/trial via admin panel.
        if (existingSubscription) {
            const currentPlan = await prisma.plan.findUnique({
                where: { id: existingSubscription.planId }
            });

            if (currentPlan && !isFreeOrTrial(currentPlan) && isFreeOrTrial(plan)) {
                throw new ValidationError('Tenant with a paid plan cannot be moved back to the free or trial plan.');
            }
        }

        const now = new Date();
        const newPeriodEnd = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

        let subscription;

        if (existingSubscription) {
            const previousPlanId = existingSubscription.planId;
            subscription = await prisma.tenantSubscription.update({
                where: { id: existingSubscription.id },
                data: {
                    planId: plan.id,
                    status: 'ACTIVE',
                    currentPeriodStart: now,
                    currentPeriodEnd: newPeriodEnd,
                },
                include: {
                    plan: true,
                },
            });

            await prisma.tenantSubscriptionHistory.create({
                data: {
                    tenantId: id,
                    subscriptionId: subscription.id,
                    planId: subscription.planId,
                    action: 'PLAN_CHANGED',
                    metadata: {
                        source: 'ADMIN_PANEL',
                        previousPlanId,
                        newPlanId: subscription.planId,
                        newPlanName: subscription.plan.displayName ?? subscription.plan.name,
                    },
                },
            });
        } else {
            subscription = await prisma.tenantSubscription.create({
                data: {
                    tenantId: id,
                    planId: plan.id,
                    status: 'ACTIVE',
                    currentPeriodStart: now,
                    currentPeriodEnd: newPeriodEnd,
                },
                include: {
                    plan: true,
                },
            });

            await prisma.tenantSubscriptionHistory.create({
                data: {
                    tenantId: id,
                    subscriptionId: subscription.id,
                    planId: subscription.planId,
                    action: 'CREATED',
                    metadata: {
                        source: 'ADMIN_PANEL',
                        planName: subscription.plan.displayName ?? subscription.plan.name,
                    },
                },
            });
        }

        // Send plan_renewed email to tenant owner (do not block on failure)
        this.sendPlanRenewedAfterUpdate(id, subscription).catch((err) => {
            logger.warn('Plan renewed email failed after plan update', { tenantId: id, error: err });
        });

        return subscription;
    }

    /** Send plan_renewed email when plan is updated. */
    private async sendPlanRenewedAfterUpdate(tenantId: string, subscription: { plan: { displayName?: string | null; name: string }; currentPeriodStart: Date; currentPeriodEnd: Date }): Promise<void> {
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
        }, { tenantId, metadata: { trigger: 'plan_update' } });
    }

    /**
     * Delete tenant (soft delete or hard delete based on requirements)
     */
    async deleteTenant(id: string) {
        await this.getTenantById(id);

        return prisma.tenant.delete({
            where: { id },
        });
    }
}

export default new TenantService();
