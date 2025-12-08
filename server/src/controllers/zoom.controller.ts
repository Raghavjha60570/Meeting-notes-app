import { Request, Response } from 'express';
import logger from '../lib/logger';
import * as zoomService from '../services/zoomSdk.service';

export const handleWebhook = async (req: Request, res: Response): Promise<void> => {
  try {
    logger.info('Zoom webhook received', { body: req.body });

    // TODO: Verify webhook signature
    // TODO: Extract meeting info
    // TODO: Trigger meeting join logic

    res.status(200).json({ success: true });
  } catch (error: any) {
    logger.error('Zoom webhook error', { error: error.message });
    res.status(500).json({ error: 'Failed to process webhook' });
  }
};

