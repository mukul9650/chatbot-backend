import { Router } from 'express';
import companyController from '@/controllers/company.controller';
import { authenticate } from '@/middleware/auth';
import { requireAdmin } from '@/middleware/adminAuth';

const router = Router();

router.use(authenticate, requireAdmin);

router.get('/single', companyController.getSingle);
router.get('/', companyController.getAll);
router.get('/:id', companyController.getById);
router.post('/', companyController.create);
router.put('/:id', companyController.update);
router.delete('/:id', companyController.delete);
router.post('/:id/smtp/test', companyController.testSmtp);
router.get('/:id/smtp/logs', companyController.getSmtpLogs);

export default router;
