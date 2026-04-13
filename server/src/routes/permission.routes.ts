import { Router } from 'express';
import permissionController from '@/controllers/permission.controller';
import { authenticate } from '@/middleware/auth';
import { requireAdmin, requireAdminPermission } from '@/middleware/adminAuth';

const router = Router();

/**
 * Backend Permission Routes
 * 
 * Security middleware:
 * 1. Authentication (JWT token) ✅
 * 2. Admin access required ✅
 * 3. Permission-based access control ✅
 * 
 * Permissions are for backend/admin users (from backend menus)
 * Uses 'permissions' table (separate from tenant_permission)
 */

// All routes require admin authentication
router.use(authenticate, requireAdmin);

// Get all backend permissions grouped by resource (for matrix view)
// GET /api/v1/admin/permissions
router.get('/', requireAdminPermission('permission', 'view'), permissionController.getAll);

// Get all backend permissions as flat list
// GET /api/v1/admin/permissions/list
router.get('/list', requireAdminPermission('permission', 'view'), permissionController.getList);

// Sync backend permissions from backend menus
// POST /api/v1/admin/permissions/sync
router.post('/sync', requireAdminPermission('permission', 'create'), permissionController.sync);

// Get a backend permission by ID
// GET /api/v1/admin/permissions/:id
router.get('/:id', requireAdminPermission('permission', 'view'), permissionController.getById);

// Create a new backend permission
// POST /api/v1/admin/permissions
router.post('/', requireAdminPermission('permission', 'create'), permissionController.create);

// Update a backend permission
// PATCH /api/v1/admin/permissions/:id
router.patch('/:id', requireAdminPermission('permission', 'edit'), permissionController.update);

// Delete a backend permission
// DELETE /api/v1/admin/permissions/:id
router.delete('/:id', requireAdminPermission('permission', 'delete'), permissionController.delete);

export default router;
