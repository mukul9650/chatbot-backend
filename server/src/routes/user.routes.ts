import { Router } from 'express';
import userController from '@/controllers/user.controller';
import { authenticate } from '@/middleware/auth';
import { requireAdmin, requireAdminPermission } from '@/middleware/adminAuth';

const router = Router();

// Profile routes (current user)
router.get('/profile', authenticate, userController.getProfile);
router.put('/profile', authenticate, userController.updateProfile);
router.post('/change-password', authenticate, userController.changePassword);
router.get('/sessions', authenticate, userController.getSessions);
router.delete('/sessions/:id', authenticate, userController.revokeSession);

// Admin user management routes (admin only)
router.get('/', authenticate, requireAdmin, requireAdminPermission('user', 'view'), userController.getAll);
router.get('/:id', authenticate, requireAdmin, requireAdminPermission('user', 'view'), userController.getById);
router.post('/', authenticate, requireAdmin, requireAdminPermission('user', 'create'), userController.create);
router.put('/:id', authenticate, requireAdmin, requireAdminPermission('user', 'edit'), userController.update);
router.delete('/:id', authenticate, requireAdmin, requireAdminPermission('user', 'delete'), userController.delete);

export default router;
