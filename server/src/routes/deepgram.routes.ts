import { Router } from 'express';
import * as deepgramController from '../controllers/deepgram.controller';

const router = Router();

router.post('/callback', deepgramController.handleCallback);

export default router;

