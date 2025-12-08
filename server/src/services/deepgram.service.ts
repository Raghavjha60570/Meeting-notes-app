import { createClient } from '@deepgram/sdk';
import logger from '../lib/logger';
import env from '../config/env';
import { deepgramQueue } from '../workers/deepgramReceiver.worker';

let deepgramClient: ReturnType<typeof createClient> | null = null;

/**
 * Initialize Deepgram client
 */
export const initializeDeepgram = (): ReturnType<typeof createClient> => {
  if (!env.DEEPGRAM_API_KEY) {
    throw new Error('DEEPGRAM_API_KEY is not set');
  }

  if (!deepgramClient) {
    deepgramClient = createClient(env.DEEPGRAM_API_KEY);
    logger.info('Deepgram client initialized');
  }

  return deepgramClient;
};

/**
 * Create Deepgram WebSocket connection for real-time transcription
 */
export const createTranscriptionConnection = (): any => {
  try {
    const client = initializeDeepgram();
    // TODO: Create WebSocket connection
    // TODO: Return connection object
    logger.info('Deepgram transcription connection created');
    return null;
  } catch (error: any) {
    logger.error('Create transcription connection error', { error: error.message });
    throw error;
  }
};

/**
 * Send audio chunk to Deepgram
 */
export const sendAudioChunk = async (connection: any, audio: Buffer): Promise<void> => {
  try {
    // TODO: Send audio chunk via WebSocket
    logger.debug('Audio chunk sent to Deepgram', { size: audio.length });
  } catch (error: any) {
    logger.error('Send audio chunk error', { error: error.message });
    throw error;
  }
};

/**
 * Queue transcript chunk for processing
 */
export const queueTranscriptChunk = async (data: {
  meetingId: string;
  timestamp: number;
  text: string;
  raw?: any;
}): Promise<void> => {
  try {
    await deepgramQueue.add('process-transcript', data);
    logger.debug('Transcript chunk queued', { meetingId: data.meetingId });
  } catch (error: any) {
    logger.error('Queue transcript chunk error', { error: error.message });
    throw error;
  }
};

