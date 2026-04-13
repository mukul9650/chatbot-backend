import { Response, NextFunction } from 'express';
import { body, param } from 'express-validator';
import permissionService from '@/services/permission.service';
import { sendSuccess } from '@/utils/response';
import { validate } from '@/middleware/validator';
import { Request } from 'express';

/**
 * Backend Permission Controller
 * 
 * Handles CRUD operations for backend permissions (from backend menus)
 * Uses 'permissions' table (separate from tenant_permission)
 */
class PermissionController {
    /**
     * Get all backend permissions grouped by resource (for matrix display)
     * GET /api/v1/admin/permissions
     */
    getAll = async (_req: Request, res: Response, next: NextFunction) => {
        try {
            const result = await permissionService.getGroupedByResource();
            sendSuccess(res, result, 'Backend permissions retrieved successfully');
        } catch (error) {
            next(error);
        }
    };

    /**
     * Get all backend permissions as flat list
     * GET /api/v1/admin/permissions/list
     */
    getList = async (_req: Request, res: Response, next: NextFunction) => {
        try {
            const result = await permissionService.getAll();
            sendSuccess(res, result.permissions, 'Backend permissions retrieved successfully');
        } catch (error) {
            next(error);
        }
    };

    /**
     * Get a backend permission by ID
     * GET /api/v1/admin/permissions/:id
     */
    getById = [
        validate([param('id').isUUID().withMessage('Invalid permission ID')]),
        async (req: Request, res: Response, next: NextFunction) => {
            try {
                const { id } = req.params;
                const permission = await permissionService.getById(id);
                sendSuccess(res, permission, 'Backend permission retrieved successfully');
            } catch (error) {
                next(error);
            }
        },
    ];

    /**
     * Create a new backend permission
     * POST /api/v1/admin/permissions
     */
    create = [
        validate([
            body('name')
                .notEmpty()
                .withMessage('Permission name is required')
                .isString()
                .trim()
                .matches(/^[a-z0-9_]+\.(create|read|update|delete)$/)
                .withMessage('Permission name must follow format: resource.action (e.g., tenant.create)'),
            body('description')
                .optional()
                .isString()
                .trim()
                .isLength({ max: 500 })
                .withMessage('Description must be less than 500 characters'),
            body('resource')
                .notEmpty()
                .withMessage('Resource is required')
                .isString()
                .trim(),
            body('action')
                .notEmpty()
                .withMessage('Action is required')
                .isString()
                .trim()
                .isIn(['create', 'read', 'update', 'delete'])
                .withMessage('Action must be one of: create, read, update, delete'),
        ]),
        async (req: Request, res: Response, next: NextFunction) => {
            try {
                const permission = await permissionService.create(req.body);
                sendSuccess(res, permission, 'Backend permission created successfully', 201);
            } catch (error) {
                next(error);
            }
        },
    ];

    /**
     * Update a backend permission
     * PATCH /api/v1/admin/permissions/:id
     */
    update = [
        validate([
            param('id').isUUID().withMessage('Invalid permission ID'),
            body('name')
                .optional()
                .isString()
                .trim()
                .matches(/^[a-z0-9_]+\.(create|read|update|delete)$/)
                .withMessage('Permission name must follow format: resource.action'),
            body('description')
                .optional()
                .isString()
                .trim()
                .isLength({ max: 500 })
                .withMessage('Description must be less than 500 characters'),
            body('resource')
                .optional()
                .isString()
                .trim(),
            body('action')
                .optional()
                .isString()
                .trim()
                .isIn(['create', 'read', 'update', 'delete'])
                .withMessage('Action must be one of: create, read, update, delete'),
        ]),
        async (req: Request, res: Response, next: NextFunction) => {
            try {
                const { id } = req.params;
                const permission = await permissionService.update(id, req.body);
                sendSuccess(res, permission, 'Backend permission updated successfully');
            } catch (error) {
                next(error);
            }
        },
    ];

    /**
     * Delete a backend permission
     * DELETE /api/v1/admin/permissions/:id
     */
    delete = [
        validate([param('id').isUUID().withMessage('Invalid permission ID')]),
        async (req: Request, res: Response, next: NextFunction) => {
            try {
                const { id } = req.params;
                await permissionService.delete(id);
                sendSuccess(res, null, 'Backend permission deleted successfully');
            } catch (error) {
                next(error);
            }
        },
    ];

    /**
     * Sync backend permissions from backend menus
     * POST /api/v1/admin/permissions/sync
     */
    sync = async (_req: Request, res: Response, next: NextFunction) => {
        try {
            const result = await permissionService.syncFromBackendMenus();
            sendSuccess(res, result, `Successfully synced ${result.synced} backend permissions from menus`);
        } catch (error) {
            next(error);
        }
    };
}

export default new PermissionController();
