import { Request, Response } from 'express';
import logger from '../lib/logger';
import * as analysisQueueService from '../services/analysisQueue.service';

export const requestAnalysis = async (req: Request, res: Response): Promise<void> => {
  try {
    const { meetingId } = req.body;

    if (!meetingId) {
      res.status(400).json({ error: 'meetingId is required' });
      return;
    }

    // Queue analysis job
    await analysisQueueService.queueAnalysis(meetingId);

    res.json({ success: true, message: 'Analysis queued' });
  } catch (error: any) {
    logger.error('Request analysis error', { error: error.message });
    res.status(500).json({ error: 'Failed to queue analysis' });
  }
};

