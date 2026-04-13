import { Router } from 'express';
import toneController from '@/controllers/tone.controller';

const router = Router();

router.get('/', toneController.getAll);
router.post('/', toneController.create);
router.put('/:id', toneController.update);
router.delete('/:id', toneController.delete);

export default router;
