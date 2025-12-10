import { Worker } from 'bullmq';
import redis from '../config/redis';
import logger from '../lib/logger';
import prisma from '../config/db';
import { runAnalysisPipeline } from '../llm/analyzer';
import { TranscriptRow } from '../llm/schema';

export const analysisWorker = new Worker(
  'analysis',
  async (job) => {
    const { meetingId } = job.data as { meetingId: string };

    logger.info('Processing analysis job', {
      jobId: job.id,
      meetingId,
      attempt: job.attemptsMade,
    });

    // Step 1 — retrieve transcripts
    const transcripts = await prisma.transcript.findMany({
      where: { meetingId },
      orderBy: { timestamp: 'asc' },
    });

    if (transcripts.length === 0) {
      logger.warn('No transcripts found for meeting', { meetingId });
      return;
    }

    const transcriptRows: TranscriptRow[] = transcripts.map((t) => ({
      id: t.id,
      text: t.text,
      timestamp: t.timestamp,
    }));

    // Step 2 — run LLM pipeline
    await runAnalysisPipeline({ meetingId, transcripts: transcriptRows });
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
    attempts: job?.attemptsMade,
  });
});

logger.info('Analysis worker started');

