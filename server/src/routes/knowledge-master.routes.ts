import { Router } from 'express';
import knowledgeMasterController from '@/controllers/knowledge-master.controller';

const router = Router();

router.get('/', knowledgeMasterController.getAll);
router.post('/', knowledgeMasterController.create);
router.put('/:id', knowledgeMasterController.update);
router.delete('/:id', knowledgeMasterController.delete);

export default router;
