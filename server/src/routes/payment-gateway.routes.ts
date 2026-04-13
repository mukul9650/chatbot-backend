import { Router } from 'express';
import paymentGatewayController from '@/controllers/payment-gateway.controller';
import { authenticate } from '@/middleware/auth';
import { requireAdmin, requireAdminPermission } from '@/middleware/adminAuth';

const router = Router();

// All Payment Gateway routes require admin access
router.use(authenticate, requireAdmin);

router.get('/',
    requireAdminPermission('payment-gateway', 'view'),
    paymentGatewayController.getAll
);

router.get('/:id',
    requireAdminPermission('payment-gateway', 'view'),
    paymentGatewayController.getById
);

router.post('/',
    requireAdminPermission('payment-gateway', 'create'),
    paymentGatewayController.create
);

router.put('/:id',
    requireAdminPermission('payment-gateway', 'edit'),
    paymentGatewayController.update
);

router.delete('/:id',
    requireAdminPermission('payment-gateway', 'delete'),
    paymentGatewayController.delete
);

export default router;
