import { Queue } from 'bullmq';
import redis from '../config/redis';
import logger from '../lib/logger';

export const analysisQueue = new Queue('analysis', {
  connection: redis,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
  },
});

/**
 * Queue an analysis job for a meeting
 */
export const queueAnalysis = async (meetingId: string): Promise<void> => {
  try {
    await analysisQueue.add('analyze-meeting', {
      meetingId,
      timestamp: Date.now(),
    });

    logger.info('Analysis job queued', { meetingId });
  } catch (error: any) {
    logger.error('Queue analysis error', { error: error.message, meetingId });
    throw error;
  }
};

