import { Response, NextFunction } from 'express';
import { body } from 'express-validator';
import bcrypt from 'bcryptjs';
import prisma from '@/config/database';
import { sendSuccess } from '@/utils/response';
import { validate } from '@/middleware/validator';
import { ConflictError, NotFoundError, UnauthorizedError, ForbiddenError } from '@/utils/errors';
import { AdminRequest } from '@/middleware/adminAuth';

class UserController {
    /**
     * Enforce tenant plan max user seats (active users).
     * maxUsers = -1 means unlimited.
     */
    private async assertTenantCanCreateAnotherActiveUser(tenantId: string): Promise<void> {
        const now = new Date();

        const subscription = await prisma.tenantSubscription.findFirst({
            where: {
                tenantId,
                status: {
                    in: ['ACTIVE', 'TRIAL'],
                },
            },
            include: {
                plan: {
                    select: {
                        id: true,
                        displayName: true,
                        maxUsers: true,
                        isActive: true,
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
        });

        if (!subscription) {
            throw new ForbiddenError('No active subscription found for this tenant');
        }

        if (subscription.plan && subscription.plan.isActive === false) {
            throw new ForbiddenError('Subscription plan is not active');
        }

        // Subscription period expiration
        if (subscription.currentPeriodEnd < now) {
            throw new ForbiddenError('Subscription has expired');
        }

        // Trial expiration (if applicable)
        if (subscription.status === 'TRIAL' && subscription.trialEndsAt && subscription.trialEndsAt < now) {
            throw new ForbiddenError('Trial period has expired');
        }

        const maxUsers = subscription.plan?.maxUsers;
        if (typeof maxUsers === 'number' && maxUsers >= 0) {
            const activeUsersCount = await prisma.tenantUser.count({
                where: { tenantId, isActive: true },
            });

            if (activeUsersCount >= maxUsers) {
                throw new ForbiddenError(
                    `User limit reached for your plan (${subscription.plan?.displayName || 'current plan'}). Max allowed active users: ${maxUsers}.`
                );
            }
        }
    }

    /**
     * Create backend admin user
     */
    create = [
        validate([
            body('email').isEmail().withMessage('Valid email is required'),
            body('name').isString().trim().notEmpty().withMessage('Name is required'),
            body('password').isString().isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
            body('phone').optional().isString().trim(),
            body('backendRoleId').optional().isUUID().withMessage('Valid backend role ID is required'),
            body('tenantId').optional().isUUID().withMessage('Valid tenant ID is required'),
            body('roleId').optional().isUUID().withMessage('Valid role ID is required'),
        ]),
        async (req: AdminRequest, res: Response, next: NextFunction): Promise<void> => {
            try {
                const { email, name, password, phone, backendRoleId, tenantId, roleId } = req.body;
                const normalizedEmail = email.toLowerCase();

                // 1. If tenantId is provided, we are creating a TenantUser
                if (tenantId) {
                    // Enforce plan max users before creating another active tenant user
                    await this.assertTenantCanCreateAnotherActiveUser(tenantId);

                    const existingUser = await prisma.tenantUser.findFirst({
                        where: { email: normalizedEmail, tenantId }
                    });

                    if (existingUser) {
                        throw new ConflictError('This email is already registered in this tenant');
                    }

                    const hashedPassword = await bcrypt.hash(password, 12);

                    const user = await prisma.tenantUser.create({
                        data: {
                            email: normalizedEmail,
                            name,
                            password: hashedPassword,
                            phone,
                            tenantId,
                            isActive: true,
                            userRoles: roleId ? {
                                create: {
                                    roleId: roleId
                                }
                            } : undefined
                        }
                    });

                    sendSuccess(res, user, 'Tenant user created successfully', 201);
                    return;
                }

                // 2. Otherwise, create an AdminUser
                const existingAdmin = await (prisma as any).adminUser.findUnique({
                    where: { email: normalizedEmail }
                });

                if (existingAdmin) {
                    throw new ConflictError('This email is already registered as an admin user');
                }

                const hashedPassword = await bcrypt.hash(password, 12);

                const admin = await (prisma as any).adminUser.create({
                    data: {
                        email: normalizedEmail,
                        name,
                        password: hashedPassword,
                        phone,
                        backendRoleId,
                        isActive: true
                    }
                });

                sendSuccess(res, admin, 'Admin user created successfully', 201);
                return;
            } catch (error) {
                next(error);
            }
        }
    ];

    /**
     * Get all admin users
     */
    getAll = async (req: AdminRequest, res: Response, next: NextFunction) => {
        try {
            const page = parseInt(req.query.page as string) || 1;
            const limit = parseInt(req.query.limit as string) || 10;
            const skip = (page - 1) * limit;

            const [admins, total] = await Promise.all([
                (prisma as any).adminUser.findMany({
                    include: {
                        backendRole: true
                    },
                    skip,
                    take: limit,
                    orderBy: {
                        createdAt: 'desc'
                    }
                }),
                (prisma as any).adminUser.count()
            ]);

            sendSuccess(res, {
                admins,
                pagination: {
                    total,
                    page,
                    limit,
                    totalPages: Math.ceil(total / limit)
                }
            }, 'Admin users retrieved successfully');
        } catch (error) {
            next(error);
        }
    };

    /**
     * Get admin or tenant user by ID
     */
    getById = async (req: AdminRequest, res: Response, next: NextFunction) => {
        try {
            const { id } = req.params;

            // 1. Try to find in AdminUser table
            let user = await (prisma as any).adminUser.findUnique({
                where: { id }
            }) as any;

            let type = 'admin';

            // 2. If not found, try TenantUser table
            if (!user) {
                user = await prisma.tenantUser.findUnique({
                    where: { id }
                });
                type = 'tenant';
            }

            if (!user) {
                throw new NotFoundError('User not found');
            }

            const { password, ...safeUser } = user;
            sendSuccess(res, { ...safeUser, type }, 'User retrieved successfully');
        } catch (error) {
            next(error);
        }
    };

    /**
     * Update admin or tenant user
     */
    update = [
        validate([
            body('name').optional().isString().trim().notEmpty().withMessage('Name cannot be empty'),
            body('email').optional().isEmail().withMessage('Valid email is required'),
            body('password').optional({ checkFalsy: true }).isString().isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
            body('phone').optional().isString().trim(),
            body('isActive').optional().isBoolean(),
        ]),
        async (req: AdminRequest, res: Response, next: NextFunction): Promise<any> => {
            try {
                const { id } = req.params;
                const { name, email, password, phone, backendRoleId, isActive } = req.body;

                // 1. Check if it's an AdminUser
                const admin = await (prisma as any).adminUser.findUnique({ where: { id } });

                if (admin) {
                    // Check if email conflicts in AdminUser table
                    if (email && email.toLowerCase() !== admin.email) {
                        const emailExists = await (prisma as any).adminUser.findFirst({
                            where: { email: email.toLowerCase(), NOT: { id } }
                        });
                        if (emailExists) throw new ConflictError('Email already in use by another admin');
                    }

                    const updateData: any = {};
                    if (name) updateData.name = name;
                    if (email) updateData.email = email.toLowerCase();
                    if (phone !== undefined) updateData.phone = phone;
                    if (password) updateData.password = await bcrypt.hash(password, 12);
                    if (backendRoleId) updateData.backendRoleId = backendRoleId;
                    if (isActive !== undefined) updateData.isActive = isActive;

                    const updatedAdmin = await (prisma as any).adminUser.update({
                        where: { id },
                        data: updateData
                    });

                    const { password: _, ...result } = updatedAdmin;
                    return sendSuccess(res, { ...result, type: 'admin' }, 'Admin user updated successfully');
                }

                // 2. If not an AdminUser, check if it's a regular TenantUser
                const user = await prisma.tenantUser.findUnique({ where: { id } });

                if (user) {
                    // If activating an inactive tenant user, enforce plan max users
                    if (isActive === true && user.isActive === false) {
                        await this.assertTenantCanCreateAnotherActiveUser(user.tenantId);
                    }

                    if (email && email.toLowerCase() !== user.email) {
                        const emailExists = await prisma.tenantUser.findFirst({
                            where: { email: email.toLowerCase(), NOT: { id } }
                        });
                        if (emailExists) throw new ConflictError('Email already in use by another user');
                    }

                    const updateData: any = {};
                    if (name) updateData.name = name;
                    if (email) updateData.email = email.toLowerCase();
                    if (phone !== undefined) updateData.phone = phone;
                    if (password) updateData.password = await bcrypt.hash(password, 12);
                    if (isActive !== undefined) updateData.isActive = isActive;

                    const updatedUser = await prisma.tenantUser.update({
                        where: { id },
                        data: updateData
                    });

                    const { password: _, ...result } = updatedUser;
                    return sendSuccess(res, { ...result, type: 'tenant' }, 'Tenant user updated successfully');
                }

                throw new NotFoundError('User not found');
            } catch (error) {
                next(error);
            }
        }
    ];

    /**
     * Delete user (admin or tenant)
     */
    delete = async (req: AdminRequest, res: Response, next: NextFunction): Promise<any> => {
        try {
            const { id } = req.params;

            // 1. Try AdminUser table
            const admin = await (prisma as any).adminUser.findUnique({
                where: { id },
                include: { backendRole: true }
            });
            if (admin) {
                // Prevent deleting the last SUPER_ADMIN
                if (admin.backendRole?.name === 'SUPER_ADMIN') {
                    const superAdminCount = await (prisma as any).adminUser.count({
                        where: {
                            backendRole: {
                                name: 'SUPER_ADMIN'
                            }
                        }
                    });
                    if (superAdminCount <= 1) throw new ConflictError('Cannot delete the last SUPER_ADMIN user');
                }

                await (prisma as any).adminUser.delete({ where: { id } });
                return sendSuccess(res, null, 'Admin user deleted successfully');
            }

            // 2. Try TenantUser table
            const user = await prisma.tenantUser.findUnique({ where: { id } });
            if (user) {
                await prisma.tenantUser.delete({ where: { id } });
                return sendSuccess(res, null, 'Tenant user deleted successfully');
            }

            throw new NotFoundError('User not found');
        } catch (error) {
            next(error);
        }
    };

    /**
     * Get current user profile
     */
    getProfile = async (req: any, res: Response, next: NextFunction) => {
        try {
            const userId = req.user?.id;
            const isAdmin = req.user?.isAdmin;

            if (!userId) {
                throw new UnauthorizedError('Authentication required');
            }

            let profile: any;

            if (isAdmin) {
                profile = await (prisma as any).adminUser.findUnique({
                    where: { id: userId }
                });
            } else {
                profile = await prisma.tenantUser.findUnique({
                    where: { id: userId }
                });
            }

            if (!profile) {
                throw new NotFoundError('Profile not found');
            }

            // Clean sensitive data
            const { password, ...safeProfile } = profile;

            sendSuccess(res, { ...safeProfile, isAdmin }, 'Profile retrieved successfully');
        } catch (error) {
            next(error);
        }
    };

    /**
     * Update current user profile
     */
    updateProfile = [
        validate([
            body('name').optional().isString().trim().notEmpty().withMessage('Name cannot be empty'),
            body('phone').optional().isString().trim(),
            body('designation').optional().isString().trim(),
            body('department').optional().isString().trim(),
            body('bio').optional().isString().trim(),
            body('avatar').optional().isString().trim(),
        ]),
        async (req: any, res: Response, next: NextFunction) => {
            try {
                const userId = req.user?.id;
                const isAdmin = req.user?.isAdmin;

                if (!userId) {
                    throw new UnauthorizedError('Authentication required');
                }

                const { name, phone, designation, department, bio, avatar } = req.body;
                const updateData: any = {
                    name: name || undefined,
                    phone: phone !== undefined ? phone : undefined,
                };

                // Add profile fields for both AdminUser and User
                updateData.designation = designation !== undefined ? designation : undefined;
                updateData.department = department !== undefined ? department : undefined;
                updateData.bio = bio !== undefined ? bio : undefined;
                updateData.avatar = avatar !== undefined ? avatar : undefined;

                let updatedProfile;
                if (isAdmin) {
                    updatedProfile = await (prisma as any).adminUser.update({
                        where: { id: userId },
                        data: updateData
                    });
                } else {
                    updatedProfile = await prisma.tenantUser.update({
                        where: { id: userId },
                        data: updateData
                    });
                }

                const { password, ...safeProfile } = updatedProfile as any;
                sendSuccess(res, safeProfile, 'Profile updated successfully');
            } catch (error) {
                next(error);
            }
        }
    ];

    /**
     * Change password
     */
    changePassword = [
        validate([
            body('currentPassword').isString().notEmpty().withMessage('Current password is required'),
            body('newPassword').isString().isLength({ min: 6 }).withMessage('New password must be at least 6 characters'),
        ]),
        async (req: any, res: Response, next: NextFunction) => {
            try {
                const userId = req.user?.id;
                const isAdmin = req.user?.isAdmin;

                if (!userId) {
                    throw new UnauthorizedError('Authentication required');
                }

                const { currentPassword, newPassword } = req.body;

                let user;
                if (isAdmin) {
                    user = await (prisma as any).adminUser.findUnique({ where: { id: userId } });
                } else {
                    user = await prisma.tenantUser.findUnique({ where: { id: userId } });
                }

                if (!user) {
                    throw new NotFoundError('User not found');
                }

                const isPasswordValid = await bcrypt.compare(currentPassword, user.password);
                if (!isPasswordValid) {
                    throw new UnauthorizedError('Current password is incorrect');
                }

                const hashedPassword = await bcrypt.hash(newPassword, 12);

                if (isAdmin) {
                    await (prisma as any).adminUser.update({
                        where: { id: userId },
                        data: { password: hashedPassword }
                    });
                } else {
                    await prisma.tenantUser.update({
                        where: { id: userId },
                        data: { password: hashedPassword }
                    });
                }

                sendSuccess(res, null, 'Password changed successfully');
            } catch (error) {
                next(error);
            }
        }
    ];

    /**
     * Get active sessions for current user
     */
    getSessions = async (req: any, res: Response, next: NextFunction) => {
        try {
            const userId = req.user?.id;
            const isAdmin = req.user?.isAdmin;

            if (!userId) {
                throw new UnauthorizedError('Authentication required');
            }

            const sessions = await prisma.session.findMany({
                where: isAdmin
                    ? { adminUserId: userId, status: 'ACTIVE' }
                    : { tenantUserId: userId, status: 'ACTIVE' },
                orderBy: { updatedAt: 'desc' }
            });

            sendSuccess(res, sessions, 'Sessions retrieved successfully');
        } catch (error) {
            next(error);
        }
    };

    /**
     * Revoke a session
     */
    revokeSession = async (req: any, res: Response, next: NextFunction) => {
        try {
            const { id } = req.params;
            const userId = req.user?.id;
            const isAdmin = req.user?.isAdmin;

            if (!userId) {
                throw new UnauthorizedError('Authentication required');
            }

            const session = await prisma.session.findUnique({
                where: { id }
            });

            if (!session) {
                throw new NotFoundError('Session not found');
            }

            // Verify session belongs to the user
            const belongsTo = isAdmin
                ? (session as any).adminUserId === userId
                : (session as any).tenantUserId === userId; // Using alias or type assertion

            if (!belongsTo) {
                throw new UnauthorizedError('Unauthorized to revoke this session');
            }

            await prisma.session.delete({
                where: { id }
            });

            sendSuccess(res, null, 'Session revoked successfully');
        } catch (error) {
            next(error);
        }
    };
}

export default new UserController();
