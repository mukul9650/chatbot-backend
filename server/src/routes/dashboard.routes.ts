import { Router } from 'express';
import dashboardController from '@/controllers/dashboard.controller';
import { authenticate } from '@/middleware/auth';
import { requireAdmin, requireAdminPermission } from '@/middleware/adminAuth';

const router = Router();

// All dashboard routes require admin access
router.use(authenticate, requireAdmin);

// GET /api/v1/dashboard/statistics
router.get('/statistics', requireAdminPermission('dashboard', 'view'), dashboardController.getStatistics);

export default router;
