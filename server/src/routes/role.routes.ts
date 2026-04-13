import { Router } from 'express';
import roleController from '@/controllers/role.controller';
import { authenticate } from '@/middleware/auth';
import { requireAdmin, requireAdminPermission } from '@/middleware/adminAuth';


const router = Router();

router.use(authenticate);
router.use(requireAdmin);

router.get('/', requireAdminPermission('role', 'view'), roleController.getRoles);
router.post('/', requireAdminPermission('role', 'create'), roleController.createRole);
router.put('/:id', requireAdminPermission('role', 'edit'), roleController.updateRole);
router.delete('/:id', requireAdminPermission('role', 'delete'), roleController.deleteRole);
router.get('/permissions', requireAdminPermission('role', 'view'), roleController.getPermissions);

export default router;
