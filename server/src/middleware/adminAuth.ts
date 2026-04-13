import { Response, NextFunction } from 'express';
import { sendError } from '@/utils/response';
import { StatusCodes } from 'http-status-codes';
import prisma from '@/config/database';
import { AuthRequest } from './auth';

export interface AdminRequest extends AuthRequest {
    adminUser?: {
        id: string;
        email: string;
        name: string | null;
        backendRoleId: string | null;
        backendRole?: any;
        permissions?: any;
    };
}

/**
 * Middleware to verify user is an admin
 * Must be used after authenticate middleware
 * 
 * Usage:
 * router.get('/tenants', authenticate, requireAdmin, controller.getAll);
 */
export const requireAdmin = async (
    req: AdminRequest,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            sendError(res, 'Authentication required', StatusCodes.UNAUTHORIZED);
            return;
        }

        // Check if user is an admin
        const adminUser = await (prisma as any).adminUser.findUnique({
            where: { id: req.user.id },
            include: {
                backendRole: {
                    include: {
                        backendRolePermissions: {
                            include: {
                                permission: true
                            }
                        }
                    }
                }
            }
        });

        if (!adminUser) {
            sendError(res, 'Admin access required. This endpoint is only available to platform administrators.', StatusCodes.FORBIDDEN);
            return;
        }

        if (!adminUser.isActive) {
            sendError(res, 'Admin account is not active', StatusCodes.FORBIDDEN);
            return;
        }

        // Update last login
        await (prisma as any).adminUser.update({
            where: { id: adminUser.id },
            data: { lastLoginAt: new Date() }
        });

        // Extract and flatten permissions
        const flattenedPermissions = adminUser.backendRole?.backendRolePermissions?.map((rp: any) => ({
            id: rp.permission.id,
            name: rp.permission.name,
            resource: rp.permission.resource,
            action: rp.permission.action
        })) || [];

        // Attach admin user to request
        req.adminUser = {
            id: adminUser.id,
            email: adminUser.email,
            name: adminUser.name,
            backendRoleId: adminUser.backendRoleId,
            backendRole: adminUser.backendRole,
            permissions: flattenedPermissions,
        };

        next();
    } catch (error) {
        sendError(res, 'Failed to verify admin access', StatusCodes.INTERNAL_SERVER_ERROR);
    }
};

/**
 * Middleware to require specific admin role
 * Must be used after requireAdmin middleware
 */
export const requireAdminRole = (...roles: string[]) => {
    return (req: AdminRequest, res: Response, next: NextFunction): void => {
        if (!req.adminUser) {
            sendError(res, 'Admin access required', StatusCodes.FORBIDDEN);
            return;
        }

        const roleName = req.adminUser.backendRole?.name;

        // SUPER_ADMIN always has access
        if (roleName === 'SUPER_ADMIN') {
            return next();
        }

        if (roles.length > 0) {
            if (!roleName || !roles.includes(roleName)) {
                sendError(res, `This action requires one of these admin roles: ${roles.join(', ')}`, StatusCodes.FORBIDDEN);
                return;
            }
        }

        next();
    };
};

/**
 * Middleware to require specific admin permission
 * Must be used after requireAdmin middleware
 * 
 * Usage:
 * router.post('/tenants', authenticate, requireAdmin, requireAdminPermission('tenant', 'create'), controller.create);
 */
export const requireAdminPermission = (resource: string, action: string) => {
    return (req: AdminRequest, res: Response, next: NextFunction): void => {
        if (!req.adminUser) {
            sendError(res, 'Admin access required', StatusCodes.FORBIDDEN);
            return;
        }

        // SUPER_ADMIN bypasses granular checks
        if (req.adminUser.backendRole?.name === 'SUPER_ADMIN') {
            return next();
        }

        const hasPermission = req.adminUser.permissions?.some(
            (p: any) => p.resource === resource && p.action === action
        );

        if (!hasPermission) {
            sendError(res, `You do not have permission to ${action} ${resource}`, StatusCodes.FORBIDDEN);
            return;
        }

        next();
    };
};
