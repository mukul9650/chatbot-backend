import { Router } from 'express';
import llmController from '@/controllers/llm.controller';
import { authenticate } from '@/middleware/auth';
import { requireAdmin, requireAdminPermission } from '@/middleware/adminAuth';

const router = Router();

// All LLM routes require admin access
router.use(authenticate, requireAdmin);

router.post('/', requireAdminPermission('llm', 'create'), llmController.create);
router.get('/', requireAdminPermission('llm', 'view'), llmController.getAll);
router.get('/:id', requireAdminPermission('llm', 'view'), llmController.getById);
router.put('/:id', requireAdminPermission('llm', 'edit'), llmController.update);
router.delete('/:id', requireAdminPermission('llm', 'delete'), llmController.delete);

export default router;
