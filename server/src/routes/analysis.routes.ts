import { Router } from 'express';
import * as analysisController from '../controllers/analysis.controller';

const router = Router();

router.post('/request', analysisController.requestAnalysis);

export default router;

