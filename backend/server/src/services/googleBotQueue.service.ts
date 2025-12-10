import { Queue, Worker, QueueEvents } from 'bullmq';
import IORedis from 'ioredis';
import env from '../config/env';
import logger from '../lib/logger';

// Redis connection for BullMQ
const redisConnection = new IORedis({
  host: env.REDIS_HOST,
  port: parseInt(env.REDIS_PORT),
  password: env.REDIS_PASSWORD,
  maxRetriesPerRequest: 3,
});

// Queue for processing Google Meet bot events
const googleBotQueue = new Queue('google-bot-events', {
  connection: redisConnection,
  defaultJobOptions: {
    removeOnComplete: 100, // Keep last 100 completed jobs
    removeOnFail: 50,      // Keep last 50 failed jobs
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
  },
});

// Queue events listener
const queueEvents = new QueueEvents('google-bot-events', {
  connection: redisConnection,
});

// Worker to process bot events
const googleBotWorker = new Worker(
  'google-bot-events',
  async (job) => {
    const { name, data } = job;

    logger.info('Processing Google Meet bot job', { jobId: job.id, type: name });

    try {
      switch (name) {
        case 'process-transcript':
          await processTranscript(data);
          break;

        case 'meeting-ended':
          await processMeetingEnded(data);
          break;

        case 'participant-event':
          await processParticipantEvent(data);
          break;

        default:
          logger.warn('Unknown job type', { type: name, data });
      }
    } catch (error: any) {
      logger.error('Job processing failed', {
        jobId: job.id,
        type: name,
        error: error.message,
        data
      });
      throw error;
    }
  },
  {
    connection: redisConnection,
    concurrency: 5, // Process up to 5 jobs simultaneously
  }
);

// Job processors
async function processTranscript(data: any): Promise<void> {
  const {
    botId,
    meetingId,
    transcript,
    confidence,
    timestamp,
    isFinal
  } = data;

  logger.debug('Processing transcript', {
    botId,
    meetingId,
    transcript: transcript.substring(0, 100) + '...',
    confidence,
    isFinal
  });

  try {
    // Here you would typically save to your database
    // For now, we'll just log and prepare for future LLM processing

    // TODO: Save transcript to database
    // await saveTranscriptToDB({
    //   meetingId,
    //   botId,
    //   transcript,
    //   confidence,
    //   timestamp,
    //   isFinal,
    // });

    // TODO: Queue for LLM analysis if final transcript
    // if (isFinal && transcript.length > 10) {
    //   await analysisQueue.add('analyze-transcript', {
    //     meetingId,
    //     transcript,
    //     timestamp,
    //   });
    // }

    logger.info('Transcript processed successfully', {
      botId,
      meetingId,
      transcriptLength: transcript.length,
      confidence
    });

  } catch (error: any) {
    logger.error('Failed to process transcript', {
      botId,
      meetingId,
      error: error.message
    });
    throw error;
  }
}

async function processMeetingEnded(data: any): Promise<void> {
  const { botId, meetingId } = data;

  logger.info('Processing meeting ended event', { botId, meetingId });

  try {
    // TODO: Update meeting status in database
    // await updateMeetingStatus(meetingId, 'ended');

    // TODO: Generate final summary
    // await analysisQueue.add('generate-summary', { meetingId });

    // TODO: Clean up any temporary resources

    logger.info('Meeting ended processing complete', { botId, meetingId });

  } catch (error: any) {
    logger.error('Failed to process meeting ended', {
      botId,
      meetingId,
      error: error.message
    });
    throw error;
  }
}

async function processParticipantEvent(data: any): Promise<void> {
  const { botId, meetingId, event, participantData, timestamp } = data;

  logger.debug('Processing participant event', {
    botId,
    meetingId,
    event,
    participantId: participantData?.id,
    participantName: participantData?.name
  });

  try {
    // TODO: Log participant events to database
    // await logParticipantEvent({
    //   meetingId,
    //   event,
    //   participantId: participantData.id,
    //   participantName: participantData.name,
    //   timestamp,
    // });

    // TODO: Update participant count metrics

  } catch (error: any) {
    logger.error('Failed to process participant event', {
      botId,
      meetingId,
      event,
      error: error.message
    });
    throw error;
  }
}

// Queue event handlers
queueEvents.on('completed', ({ jobId, returnvalue }) => {
  logger.debug('Job completed', { jobId, returnvalue });
});

queueEvents.on('failed', ({ jobId, failedReason }) => {
  logger.error('Job failed', { jobId, failedReason });
});

queueEvents.on('stalled', ({ jobId }) => {
  logger.warn('Job stalled', { jobId });
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('Shutting down Google Meet bot queue');
  await googleBotQueue.close();
  await googleBotWorker.close();
  await redisConnection.quit();
});

process.on('SIGINT', async () => {
  logger.info('Shutting down Google Meet bot queue');
  await googleBotQueue.close();
  await googleBotWorker.close();
  await redisConnection.quit();
});

export { googleBotQueue, googleBotWorker };
