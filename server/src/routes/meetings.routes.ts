import { Router } from 'express';
import * as meetingsController from '../controllers/meetings.controller';

const router = Router();

router.get('/', meetingsController.getMeetings);
router.get('/:id', meetingsController.getMeetingById);
router.get('/:id/transcript', meetingsController.getTranscript);

export default router;

