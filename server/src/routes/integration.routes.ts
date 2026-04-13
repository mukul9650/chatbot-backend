import { Router } from 'express';
import IntegrationController from '../controllers/integration.controller';

const router = Router();

router.post('/', IntegrationController.create);
router.get('/', IntegrationController.getAll);
router.get('/:id', IntegrationController.getById);
router.put('/:id', IntegrationController.update);
router.delete('/:id', IntegrationController.delete);

export default router;
