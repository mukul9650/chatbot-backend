import { Router } from 'express';
import menuController from '@/controllers/menu.controller';
import { authenticate } from '@/middleware/auth';
import { requireAdmin, requireAdminPermission } from '@/middleware/adminAuth';

const router = Router();

// All menu routes require admin access
router.use(authenticate, requireAdmin);

router.post('/', requireAdminPermission('menu', 'create'), menuController.create);
router.get('/', requireAdminPermission('menu', 'view'), menuController.getAll);
router.get('/hierarchy', menuController.getHierarchy);
router.get('/:id', requireAdminPermission('menu', 'view'), menuController.getById);
router.put('/:id', requireAdminPermission('menu', 'edit'), menuController.update);
router.delete('/:id', requireAdminPermission('menu', 'delete'), menuController.delete);

export default router;
