import { Request, Response, NextFunction } from 'express';
import { body } from 'express-validator';
import prisma from '@/config/database';
import { sendSuccess } from '@/utils/response';
import { validate } from '@/middleware/validator';
import { ConflictError, NotFoundError } from '@/utils/errors';

class RoleController {
    /**
     * Create tenant role
     */
    createRole = [
        validate([
            body('name').isString().trim().notEmpty().withMessage('Role name is required'),
            body('description').optional().isString().trim(),
            body('permissions').optional().isArray().withMessage('Permissions must be an array'),
        ]),
        async (req: Request, res: Response, next: NextFunction) => {
            try {
                const { name, description, permissions } = req.body;
                const tenantId = (req as any).user?.tenantId; // Assumes tenantId is attached to user/req

                if (!tenantId) {
                    // If tenant context is missing (e.g. admin call), it might need to be passed or extracted
                    // But strictly speaking, RoleController is for tenant roles.
                    // Let's assume req.params.tenantId or req.user.tenantId
                    // For now, let's look at how it was. usually req.user.tenantId for logged in tenant user.
                }

                // If this is accessed by backend admin impersonating or managing tenant, tenantId might be in body/query.
                // However, standard tenant role management is usually done by tenant admin.

                const targetTenantId = tenantId || req.body.tenantId;
                if (!targetTenantId) throw new Error("Tenant ID required");

                // Check for existing role in tenant
                const existingRole = await prisma.role.findFirst({
                    where: {
                        name,
                        tenantId: targetTenantId
                    }
                });

                if (existingRole) {
                    throw new ConflictError('A role with this name already exists in this organization');
                }

                const role = await prisma.$transaction(async (tx) => {
                    const newRole = await tx.role.create({
                        data: {
                            name,
                            description,
                            tenantId: targetTenantId,
                            isSystem: false // User created roles are never system roles
                        }
                    });

                    if (permissions && permissions.length > 0) {
                        await tx.rolePermission.createMany({
                            data: permissions.map((pId: string) => ({
                                roleId: newRole.id,
                                permissionId: pId
                            }))
                        });
                    }
                    return newRole;
                });

                sendSuccess(res, role, 'Role created successfully', 201);
            } catch (error) {
                next(error);
            }
        }
    ];

    /**
     * Get all roles for tenant
     */
    getRoles = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const tenantId = (req as any).user?.tenantId || req.query.tenantId;

            if (!tenantId) {
                // If no tenantId, maybe return empty or error. 
                // Legacy behavior: return empty or throw.
                return sendSuccess(res, [], 'No tenant context found');
            }

            const roles = await prisma.role.findMany({
                where: { tenantId: String(tenantId) },
                include: {
                    rolePermissions: {
                        include: {
                            permission: true
                        }
                    },
                    _count: {
                        select: { userRoles: true }
                    }
                },
                orderBy: {
                    name: 'asc'
                }
            });

            sendSuccess(res, roles, 'Roles fetched successfully');
        } catch (error) {
            next(error);
        }
    };

    /**
     * Update role
     */
    updateRole = [
        validate([
            body('name').optional().isString().trim().notEmpty(),
            body('description').optional().isString().trim(),
            body('permissions').optional().isArray()
        ]),
        async (req: Request, res: Response, next: NextFunction) => {
            try {
                const { id } = req.params;
                const { name, description, permissions } = req.body;
                const tenantId = (req as any).user?.tenantId || req.body.tenantId;

                const role = await prisma.role.findUnique({
                    where: { id }
                });

                if (!role) throw new NotFoundError('Role not found');
                if (tenantId && role.tenantId !== tenantId) throw new NotFoundError('Role not found'); // Safety check
                if (role.isSystem) throw new ConflictError('Cannot modify system roles');

                const updatedRole = await prisma.$transaction(async (tx) => {
                    const updated = await tx.role.update({
                        where: { id },
                        data: {
                            name,
                            description
                        }
                    });

                    if (permissions) {
                        await tx.rolePermission.deleteMany({ where: { roleId: id } });
                        if (permissions.length > 0) {
                            await tx.rolePermission.createMany({
                                data: permissions.map((pId: string) => ({
                                    roleId: id,
                                    permissionId: pId
                                }))
                            });
                        }
                    }
                    return updated;
                });

                sendSuccess(res, updatedRole, 'Role updated successfully');
            } catch (error) {
                next(error);
            }
        }
    ];

    /**
     * Delete role
     */
    deleteRole = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { id } = req.params;
            const tenantId = (req as any).user?.tenantId || req.query.tenantId;

            const role = await prisma.role.findUnique({ where: { id } });

            if (!role) throw new NotFoundError('Role not found');
            if (tenantId && role.tenantId !== String(tenantId)) throw new NotFoundError('Role not found');
            if (role.isSystem) throw new ConflictError('Cannot delete system roles');

            await prisma.role.delete({ where: { id } });

            sendSuccess(res, null, 'Role deleted successfully');
        } catch (error) {
            next(error);
        }
    };

    /**
     * Get permissions
     */
    getPermissions = async (_req: Request, res: Response, next: NextFunction) => {
        try {
            const permissions = await prisma.permission.findMany({
                orderBy: [
                    { resource: 'asc' },
                    { action: 'asc' }
                ]
            });
            sendSuccess(res, permissions, 'Permissions fetched successfully');
        } catch (error) {
            next(error);
        }
    };
}

export default new RoleController();
