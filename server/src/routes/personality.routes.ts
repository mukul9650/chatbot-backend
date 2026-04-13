import { Router } from 'express';
import personalityController from '@/controllers/personality.controller';

const router = Router();

router.get('/', personalityController.getAll);
router.post('/', personalityController.create);
router.put('/:id', personalityController.update);
router.delete('/:id', personalityController.delete);

export default router;
