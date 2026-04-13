import { Router } from 'express';
import invitationController from '@/controllers/invitation.controller';
import { authenticate } from '@/middleware/auth';
import { requireAdmin, requireAdminPermission } from '@/middleware/adminAuth';

const router = Router();

// All invitation routes require admin access
router.post('/', authenticate, requireAdmin, requireAdminPermission('user', 'create'), invitationController.createInvitation);
router.post('/:id/resend', authenticate, requireAdmin, requireAdminPermission('user', 'create'), invitationController.resendInvitation);
router.delete('/:id', authenticate, requireAdmin, requireAdminPermission('user', 'delete'), invitationController.cancelInvitation);

export default router;
