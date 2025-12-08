import { Worker, Queue } from 'bullmq';
import redis from '../config/redis';
import logger from '../lib/logger';
import * as transcriptService from '../services/transcript.service';

// Queue for receiving Deepgram transcript chunks
export const deepgramQueue = new Queue('deepgram', {
  connection: redis,
});

// Worker to process Deepgram transcript chunks
export const deepgramWorker = new Worker(
  'deepgram',
  async (job) => {
    try {
      const { meetingId, timestamp, text, raw } = job.data;

      logger.info('Processing Deepgram transcript chunk', {
        jobId: job.id,
        meetingId,
        timestamp,
      });

      await transcriptService.storeTranscriptChunk({
        meetingId,
        timestamp,
        text,
        raw,
      });

      logger.info('Deepgram transcript chunk processed', {
        jobId: job.id,
        meetingId,
      });
    } catch (error: any) {
      logger.error('Deepgram worker error', {
        error: error.message,
        jobId: job.id,
      });
      throw error;
    }
  },
  {
    connection: redis,
    concurrency: 5,
  }
);

deepgramWorker.on('completed', (job) => {
  logger.info('Deepgram job completed', { jobId: job.id });
});

deepgramWorker.on('failed', (job, err) => {
  logger.error('Deepgram job failed', {
    jobId: job?.id,
    error: err.message,
  });
});

logger.info('Deepgram receiver worker started');

