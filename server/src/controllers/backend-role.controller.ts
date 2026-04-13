import { Request, Response, NextFunction } from 'express';
import { body } from 'express-validator';
import prisma from '@/config/database';
import { sendSuccess } from '@/utils/response';
import { validate } from '@/middleware/validator';
import { ConflictError, NotFoundError } from '@/utils/errors';
import permissionService from '@/services/permission.service';

class BackendRoleController {
    /**
     * Create backend role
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

                // 1. Check if role already exists
                const existingRole = await (prisma as any).backendRole.findUnique({
                    where: {
                        name
                    }
                });

                if (existingRole) {
                    throw new ConflictError('A backend role with this name already exists');
                }

                // 2. Create role and permissions
                const role = await prisma.$transaction(async (tx) => {
                    const newRole = await (tx as any).backendRole.create({
                        data: {
                            name,
                            description,
                            isSystem: false
                        }
                    });

                    if (permissions && permissions.length > 0) {
                        await (tx as any).backendRolePermission.createMany({
                            data: permissions.map((pId: string) => ({
                                backendRoleId: newRole.id,
                                permissionId: pId
                            }))
                        });
                    }

                    return newRole;
                });

                sendSuccess(res, role, 'Backend role created successfully');
            } catch (error) {
                next(error);
            }
        }
    ];

    /**
     * Update backend role
     */
    updateRole = [
        validate([
            body('name').optional().isString().trim().notEmpty().withMessage('Role name cannot be empty'),
            body('description').optional().isString().trim(),
            body('permissions').optional().isArray().withMessage('Permissions must be an array'),
        ]),
        async (req: Request, res: Response, next: NextFunction) => {
            try {
                const { id } = req.params;
                const { name, description, permissions } = req.body;

                const role = await prisma.$transaction(async (tx) => {
                    // Check if role is system role
                    const existingRole = await (tx as any).backendRole.findUnique({
                        where: { id }
                    });

                    if (!existingRole) {
                        throw new NotFoundError('Backend role not found');
                    }

                    if (existingRole.name === 'SUPER_ADMIN') {
                        throw new ConflictError('Super Admin role cannot be modified');
                    }

                    const updatedRole = await (tx as any).backendRole.update({
                        where: { id },
                        data: {
                            name,
                            description
                        }
                    });

                    if (permissions !== undefined) {
                        // Delete existing permissions
                        await (tx as any).backendRolePermission.deleteMany({
                            where: { backendRoleId: id }
                        });

                        // Add new permissions
                        if (permissions.length > 0) {
                            await (tx as any).backendRolePermission.createMany({
                                data: permissions.map((pId: string) => ({
                                    backendRoleId: id,
                                    permissionId: pId
                                }))
                            });
                        }
                    }

                    return updatedRole;
                });

                sendSuccess(res, role, 'Backend role updated successfully');
            } catch (error) {
                next(error);
            }
        }
    ];

    /**
     * Delete backend role
     */
    deleteRole = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { id } = req.params;

            const role = await (prisma as any).backendRole.findUnique({
                where: { id }
            });

            if (!role) {
                throw new NotFoundError('Backend role not found');
            }

            if (role.isSystem) {
                throw new ConflictError('System roles cannot be deleted');
            }

            await (prisma as any).backendRole.delete({
                where: { id }
            });

            sendSuccess(res, null, 'Backend role deleted successfully');
        } catch (error) {
            next(error);
        }
    };

    /**
     * Get all backend roles
     */
    getRoles = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const page = parseInt(req.query.page as string) || 1;
            const limit = parseInt(req.query.limit as string) || 10;
            const skip = (page - 1) * limit;

            const [roles, total] = await Promise.all([
                (prisma as any).backendRole.findMany({
                    include: {
                        backendRolePermissions: {
                            include: {
                                permission: true
                            }
                        }
                    },
                    skip,
                    take: limit,
                    orderBy: {
                        name: 'asc'
                    }
                }),
                (prisma as any).backendRole.count()
            ]);

            sendSuccess(res, {
                roles,
                pagination: {
                    total,
                    page,
                    limit,
                    totalPages: Math.ceil(total / limit)
                }
            }, 'Roles fetched successfully');
        } catch (error) {
            next(error);
        }
    };

    /**
     * Get all backend permissions (grouped by resource)
     */
    getPermissions = async (_req: Request, res: Response, next: NextFunction) => {
        try {
            const result = await permissionService.getGroupedByResource();
            sendSuccess(res, result, 'Backend permissions fetched successfully');
        } catch (error) {
            next(error);
        }
    };

    /**
     * Get all backend permissions (flat list)
     */
    getPermissionsList = async (_req: Request, res: Response, next: NextFunction) => {
        try {
            const result = await permissionService.getAll();
            sendSuccess(res, result.permissions, 'Backend permissions fetched successfully');
        } catch (error) {
            next(error);
        }
    };

    /**
     * Sync backend permissions from backend menus
     */
    syncPermissions = async (_req: Request, res: Response, next: NextFunction) => {
        try {
            const result = await permissionService.syncFromBackendMenus();
            sendSuccess(res, result, `Successfully synced ${result.synced} backend permissions from menus`);
        } catch (error) {
            next(error);
        }
    };
}

export default new BackendRoleController();
