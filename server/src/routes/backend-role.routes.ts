import { Router } from 'express';
import backendRoleController from '@/controllers/backend-role.controller';
import { authenticate } from '@/middleware/auth';
import { requireAdmin, requireAdminRole, requireAdminPermission } from '@/middleware/adminAuth';

const router = Router();

// All backend role routes require admin access and SUPER_ADMIN role
router.use(authenticate, requireAdmin);

router.post('/', requireAdminRole('SUPER_ADMIN'), requireAdminPermission('role', 'create'), backendRoleController.createRole);
router.get('/permissions', requireAdminPermission('role', 'view'), backendRoleController.getPermissions);
router.get('/permissions/list', requireAdminPermission('role', 'view'), backendRoleController.getPermissionsList);
router.post('/permissions/sync', requireAdminPermission('role', 'create'), backendRoleController.syncPermissions);
router.get('/', requireAdminPermission('role', 'view'), backendRoleController.getRoles);
router.put('/:id', requireAdminRole('SUPER_ADMIN'), requireAdminPermission('role', 'edit'), backendRoleController.updateRole);
router.delete('/:id', requireAdminRole('SUPER_ADMIN'), requireAdminPermission('role', 'delete'), backendRoleController.deleteRole);

export default router;
