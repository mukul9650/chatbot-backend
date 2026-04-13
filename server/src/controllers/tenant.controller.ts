import { Request, Response, NextFunction } from 'express';
import { body } from 'express-validator';
import bcrypt from 'bcryptjs';
import tenantService from '@/services/tenant.service';
import { sendSuccess } from '@/utils/response';
import { validate } from '@/middleware/validator';
import { AdminRequest } from '@/middleware/adminAuth';
import { ConflictError } from '@/utils/errors';
import prisma from '@/config/database';

class TenantController {
    /**
     * Get all tenants
     */
    getAll = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const page = parseInt(req.query.page as string) || 1;
            const limit = parseInt(req.query.limit as string) || 10;
            const rawStatus = (req.query.status as string | undefined)?.toLowerCase();
            const status =
                rawStatus === 'active' || rawStatus === 'inactive' ? (rawStatus as 'active' | 'inactive') : undefined;
            const result = await tenantService.listTenants(page, limit, status);
            sendSuccess(res, result, 'Tenants retrieved successfully');
        } catch (error) {
            next(error);
        }
    };

    /**
     * Get tenant by ID (admins can access any tenant)
     */
    getById = async (req: AdminRequest, res: Response, next: NextFunction) => {
        try {
            const requestedTenantId = req.params.id;
            const tenant = await tenantService.getTenantById(requestedTenantId);
            sendSuccess(res, tenant, 'Tenant retrieved successfully');
        } catch (error) {
            next(error);
        }
    };

    /**
     * Update tenant (admins can update any tenant)
     */
    update = [
        validate([
            body('tenantName').optional().isString().trim().isLength({ min: 2, max: 100 }),
            body('tenantSlug').optional().isString().trim().matches(/^[a-z0-9-]+$/),
            body('isActive').optional().isBoolean(),
            body('settings')
                .optional()
                .isObject()
                .withMessage('Settings must be an object')
                .custom((value) => {
                    if (value) {
                        // Validate mandatory fields in settings
                        if (value.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.contactEmail)) {
                            throw new Error('Contact email must be a valid email address');
                        }
                        if (value.phone) {
                            if (typeof value.phone !== 'string') {
                                throw new Error('Phone must be a string');
                            }
                            const phoneLength = value.phone.trim().length;
                            if (phoneLength < 10 || phoneLength > 16) {
                                throw new Error('Phone number must be between 10 and 16 characters');
                            }
                        }
                        if (value.address && typeof value.address !== 'string') {
                            throw new Error('Address must be a string');
                        }
                        if (value.billing) {
                            if (value.billing.billingEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.billing.billingEmail)) {
                                throw new Error('Billing email must be a valid email address');
                            }
                            if (value.billing.taxId) {
                                if (typeof value.billing.taxId !== 'string') {
                                    throw new Error('Tax ID must be a string');
                                }
                                // Remove non-digit characters for validation
                                const digitsOnly = value.billing.taxId.replace(/\D/g, '');
                                if (digitsOnly.length < 10 || digitsOnly.length > 15) {
                                    throw new Error('Tax ID must be 10 to 15 digits');
                                }
                            }
                        }
                    }
                    return true;
                }),
            body('name').optional().isString().trim().notEmpty(),
            body('email').optional().isEmail(),
            body('password').optional().isString().isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
        ]),
        async (req: AdminRequest, res: Response, next: NextFunction) => {
            try {
                const requestedTenantId = req.params.id;
                const { tenantName, tenantSlug, isActive, settings, name, email, password } = req.body;

                // Map frontend fields to backend model fields
                const updateData: any = {};
                if (tenantName) updateData.name = tenantName;
                if (tenantSlug) updateData.slug = tenantSlug;
                if (isActive !== undefined) updateData.isActive = isActive;
                if (settings) updateData.settings = settings;

                // 1. Update the tenant itself
                const tenant = await tenantService.updateTenant(requestedTenantId, updateData);

                // 2. Update the "Owner" User if name/email/password are provided
                if (name || email || password) {
                    const ownerTenantUser = await prisma.tenantUser.findFirst({
                        where: { tenantId: requestedTenantId },
                        orderBy: { joinedAt: 'asc' }
                    });

                    if (ownerTenantUser) {
                        const emailNorm = (email && typeof email === 'string' ? email.trim().toLowerCase() : '') || '';
                        const ownerEmailNorm = (ownerTenantUser.email && typeof ownerTenantUser.email === 'string' ? ownerTenantUser.email.trim().toLowerCase() : '') || '';

                        // Only validate email if it's actually being changed (compare normalised to avoid false conflict when only case/whitespace differs)
                        if (emailNorm && emailNorm !== ownerEmailNorm) {
                            const emailExists = await prisma.tenantUser.findFirst({
                                where: {
                                    tenantId: requestedTenantId,
                                    email: { equals: emailNorm, mode: 'insensitive' },
                                    id: { not: ownerTenantUser.id }
                                }
                            });

                            if (emailExists) {
                                throw new ConflictError('A user with this email already exists in this tenant');
                            }
                        }

                        // Only update fields that are actually provided and different
                        const ownerUpdateData: any = {};
                        if (name && name !== ownerTenantUser.name) {
                            ownerUpdateData.name = name;
                        }
                        if (emailNorm && emailNorm !== ownerEmailNorm) {
                            ownerUpdateData.email = emailNorm;
                        }
                        if (password && password.trim() !== '') {
                            ownerUpdateData.password = await bcrypt.hash(password, 12);
                        }

                        // Only perform update if there's something to update
                        if (Object.keys(ownerUpdateData).length > 0) {
                            await prisma.tenantUser.update({
                                where: { id: ownerTenantUser.id },
                                data: ownerUpdateData
                            });
                        }
                    }
                }

                sendSuccess(res, tenant, 'Tenant updated successfully');
            } catch (error) {
                next(error);
            }
        },
    ];

    /**
     * Update tenant plan (admins can update any tenant's plan)
     */
    updatePlan = [
        validate([
            body('planName').isString().trim().notEmpty().withMessage('Plan name is required'),
        ]),
        async (req: AdminRequest, res: Response, next: NextFunction) => {
            try {
                const requestedTenantId = req.params.id;
                const { planName } = req.body;
                const subscription: any = await tenantService.updateTenantPlan(requestedTenantId, planName);

                sendSuccess(res, subscription, 'Tenant plan updated successfully');
            } catch (error) {
                next(error);
            }
        },
    ];

    /**
     * Get paginated users for a tenant (admins can access any tenant)
     */
    getUsers = async (req: AdminRequest, res: Response, next: NextFunction) => {
        try {
            const requestedTenantId = req.params.id;
            const page = parseInt(req.query.page as string) || 1;
            const limit = parseInt(req.query.limit as string) || 10;
            const result = await tenantService.getTenantUsers(requestedTenantId, page, limit);
            sendSuccess(res, result, 'Tenant users retrieved successfully');
        } catch (error) {
            next(error);
        }
    };

    /**
     * Get paginated roles for a tenant (admins can access any tenant)
     */
    getRoles = async (req: AdminRequest, res: Response, next: NextFunction) => {
        try {
            const requestedTenantId = req.params.id;
            const page = parseInt(req.query.page as string) || 1;
            const limit = parseInt(req.query.limit as string) || 10;
            const result = await tenantService.getTenantRoles(requestedTenantId, page, limit);
            sendSuccess(res, result, 'Tenant roles retrieved successfully');
        } catch (error) {
            next(error);
        }
    };

    /**
     * Get paginated invitations for a tenant (admins can access any tenant)
     */
    getInvitations = async (req: AdminRequest, res: Response, next: NextFunction) => {
        try {
            const requestedTenantId = req.params.id;
            const page = parseInt(req.query.page as string) || 1;
            const limit = parseInt(req.query.limit as string) || 10;
            const result = await tenantService.getTenantInvitations(requestedTenantId, page, limit);
            sendSuccess(res, result, 'Tenant invitations retrieved successfully');
        } catch (error) {
            next(error);
        }
    };

    /**
     * Get paginated audit logs for a tenant (admins can access any tenant)
     */
    getAuditLogs = async (req: AdminRequest, res: Response, next: NextFunction) => {
        try {
            const requestedTenantId = req.params.id;
            const page = parseInt(req.query.page as string) || 1;
            const limit = parseInt(req.query.limit as string) || 10;
            const result = await tenantService.getTenantAuditLogs(requestedTenantId, page, limit);
            sendSuccess(res, result, 'Tenant audit logs retrieved successfully');
        } catch (error) {
            next(error);
        }
    };

    /**
     * Delete tenant (admins can delete any tenant)
     */
    delete = async (req: AdminRequest, res: Response, next: NextFunction) => {
        try {
            const requestedTenantId = req.params.id;
            await tenantService.deleteTenant(requestedTenantId);
            sendSuccess(res, null, 'Tenant deleted successfully');
        } catch (error) {
            next(error);
        }
    };
}

export default new TenantController();
