import { Worker } from 'bullmq';
import redis from '../config/redis';
import logger from '../lib/logger';
import prisma from '../config/db';
import * as analysisQueueService from '../services/analysisQueue.service';

export const analysisWorker = new Worker(
  'analysis',
  async (job) => {
    try {
      const { meetingId } = job.data;

      logger.info('Processing analysis job', {
        jobId: job.id,
        meetingId,
      });

      // Get all transcripts for the meeting
      const transcripts = await prisma.transcript.findMany({
        where: { meetingId },
        orderBy: { timestamp: 'asc' },
      });

      if (transcripts.length === 0) {
        logger.warn('No transcripts found for meeting', { meetingId });
        return;
      }

      // Prepare data for LLM analysis
      const transcriptData = transcripts.map((t) => ({
        timestamp: t.timestamp,
        text: t.text,
      }));

      logger.info('Transcript data prepared for analysis', {
        meetingId,
        chunkCount: transcriptData.length,
      });

      // TODO: This is where LLM analysis would be triggered
      // For now, we just log that data is prepared
      // The actual LLM logic will be implemented in a separate service

    } catch (error: any) {
      logger.error('Analysis worker error', {
        error: error.message,
        jobId: job.id,
      });
      throw error;
    }
  },
  {
    connection: redis,
    concurrency: 2,
  }
);

analysisWorker.on('completed', (job) => {
  logger.info('Analysis job completed', { jobId: job.id });
});

analysisWorker.on('failed', (job, err) => {
  logger.error('Analysis job failed', {
    jobId: job?.id,
    error: err.message,
  });
});

logger.info('Analysis worker started');

