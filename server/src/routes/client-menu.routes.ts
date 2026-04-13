import { Router } from 'express';
import clientMenuController from '@/controllers/client-menu.controller';
import { authenticate } from '@/middleware/auth';
import { requireAdmin, requireAdminPermission } from '@/middleware/adminAuth';

const router = Router();

// All client menu routes require admin access
router.use(authenticate, requireAdmin);

router.post('/', requireAdminPermission('client-menu', 'create'), clientMenuController.create);
router.get('/', requireAdminPermission('client-menu', 'view'), clientMenuController.getAll);
router.get('/hierarchy', clientMenuController.getHierarchy);
router.get('/:id', requireAdminPermission('client-menu', 'view'), clientMenuController.getById);
router.put('/:id', requireAdminPermission('client-menu', 'edit'), clientMenuController.update);
router.delete('/:id', requireAdminPermission('client-menu', 'delete'), clientMenuController.delete);

export default router;
