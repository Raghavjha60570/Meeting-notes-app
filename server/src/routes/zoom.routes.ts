import { Router } from 'express';
import * as zoomController from '../controllers/zoom.controller';

const router = Router();

router.post('/webhook', zoomController.handleWebhook);

export default router;

