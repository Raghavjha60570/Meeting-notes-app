import { Router, Request, Response, NextFunction } from 'express';
import { googleController } from '../controllers/google.controller';

const router = Router();

/**
 * @route POST /api/google/join
 * @desc Start a Google Meet bot session
 * @access Public (should be protected in production)
 */
router.post('/join', async (req: Request, res: Response, next: NextFunction) => {
  try {
    await googleController.joinMeeting(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @route POST /api/google/stop
 * @desc Stop a Google Meet bot session
 * @access Public (should be protected in production)
 */
router.post('/stop', async (req: Request, res: Response, next: NextFunction) => {
  try {
    await googleController.stopBot(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @route GET /api/google/status/:botId
 * @desc Get status of a Google Meet bot session
 * @access Public (should be protected in production)
 */
router.get('/status/:botId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    await googleController.getBotStatus(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @route GET /api/google/bots
 * @desc Get all active bot sessions
 * @access Public (should be protected in production)
 */
router.get('/bots', async (req: Request, res: Response, next: NextFunction) => {
  try {
    await googleController.getActiveBots(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @route GET /api/google/system-info
 * @desc Get system information for debugging
 * @access Public (should be protected in production)
 */
router.get('/system-info', async (req: Request, res: Response, next: NextFunction) => {
  try {
    await googleController.getSystemInfo(req, res);
  } catch (error) {
    next(error);
  }
});

export default router;
