import { Router } from 'express';
import planController from '@/controllers/plan.controller';
import { authenticate } from '@/middleware/auth';
import { requireAdmin, requireAdminPermission } from '@/middleware/adminAuth';

const router = Router();


// All plan routes require admin access
router.use(authenticate, requireAdmin);

router.post('/', requireAdminPermission('plan', 'create'), planController.create);
router.get('/', requireAdminPermission('plan', 'view'), planController.getAll);
router.get('/:id', requireAdminPermission('plan', 'view'), planController.getById);
router.put('/:id', requireAdminPermission('plan', 'edit'), planController.update);

export default router;
