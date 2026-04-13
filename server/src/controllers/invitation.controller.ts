import { Request, Response, NextFunction } from 'express';
import { body } from 'express-validator';
import prisma from '@/config/database';
import { sendSuccess } from '@/utils/response';
import { validate } from '@/middleware/validator';
import { ConflictError, NotFoundError } from '@/utils/errors';
import crypto from 'crypto';

class InvitationController {
    /**
     * Create invitation
     */
    createInvitation = [
        validate([
            body('email').isEmail().withMessage('Valid email is required'),
            body('backendRoleId').isUUID().withMessage('Valid role ID is required'),
            body('tenantId').isUUID().withMessage('Valid tenant ID is required'),
            body('invitedBy').optional().isString(), // User ID
        ]),
        async (req: Request, res: Response, next: NextFunction) => {
            try {
                const { email, backendRoleId, tenantId, invitedBy } = req.body;

                // 1. Check if tenant exists
                const tenant = await prisma.tenant.findUnique({
                    where: { id: tenantId }
                });

                if (!tenant) {
                    throw new NotFoundError('Tenant not found');
                }

                // 2. Check if role exists
                const role = await (prisma as any).backendRole.findUnique({
                    where: { id: backendRoleId }
                });

                if (!role) {
                    throw new NotFoundError('Role not found');
                }

                // 3. Check if user already exists in this tenant
                const existingUser = await prisma.tenantUser.findUnique({
                    where: {
                        tenantId_email: {
                            tenantId: tenantId,
                            email: email.toLowerCase(),
                        },
                    },
                });
                if (existingUser) {
                    throw new ConflictError('User is already a member of this tenant');
                }

                // 4. Check if pending invitation already exists
                const existingInvitation = await prisma.invitation.findFirst({
                    where: {
                        tenantId,
                        email,
                        status: 'PENDING'
                    }
                });

                if (existingInvitation) {
                    throw new ConflictError('A pending invitation already exists for this email');
                }

                // 5. Create invitation
                const invitation = await (prisma as any).invitation.create({
                    data: {
                        email,
                        backendRoleId,
                        tenantId,
                        invitedBy: invitedBy || 'system',
                        token: crypto.randomBytes(32).toString('hex'),
                        status: 'PENDING',
                        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
                    }
                });

                sendSuccess(res, invitation, 'Invitation sent successfully');
            } catch (error) {
                next(error);
            }
        }
    ];

    /**
     * Cancel invitation
     */
    cancelInvitation = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { id } = req.params;

            await prisma.invitation.delete({
                where: { id }
            });

            sendSuccess(res, null, 'Invitation cancelled successfully');
        } catch (error) {
            next(error);
        }
    };

    /**
     * Resend invitation
     */
    resendInvitation = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { id } = req.params;

            const invitation = await prisma.invitation.update({
                where: { id },
                data: {
                    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // Reset expiry
                    status: 'PENDING'
                }
            });

            // In a real app, this would trigger an email
            sendSuccess(res, invitation, 'Invitation resent successfully');
        } catch (error) {
            next(error);
        }
    };
}

export default new InvitationController();
