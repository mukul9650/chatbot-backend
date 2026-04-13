import { Router } from 'express';
import tenantController from '@/controllers/tenant.controller';
import { authenticate } from '@/middleware/auth';
import { requireAdmin, requireAdminRole, requireAdminPermission } from '@/middleware/adminAuth';

const router = Router();

// All routes require admin access
router.get('/', authenticate, requireAdmin, requireAdminPermission('tenant', 'view'), tenantController.getAll);
router.get('/:id', authenticate, requireAdmin, requireAdminPermission('tenant', 'view'), tenantController.getById);
router.get('/:id/users', authenticate, requireAdmin, requireAdminPermission('user', 'view'), tenantController.getUsers);
router.get('/:id/roles', authenticate, requireAdmin, requireAdminPermission('role', 'view'), tenantController.getRoles);
router.get('/:id/invitations', authenticate, requireAdmin, requireAdminPermission('user', 'view'), tenantController.getInvitations);
router.get('/:id/audit-logs', authenticate, requireAdmin, requireAdminPermission('tenant', 'view'), tenantController.getAuditLogs);
router.put('/:id', authenticate, requireAdmin, requireAdminPermission('tenant', 'edit'), tenantController.update);
router.put('/:id/plan', authenticate, requireAdmin, requireAdminPermission('plan', 'edit'), tenantController.updatePlan);
// Only users with tenant:delete permission can delete tenants
router.delete('/:id', authenticate, requireAdmin, requireAdminPermission('tenant', 'delete'), tenantController.delete);

export default router;
