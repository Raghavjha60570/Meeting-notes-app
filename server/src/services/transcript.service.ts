import prisma from '../config/db';
import logger from '../lib/logger';

export interface TranscriptChunk {
  meetingId: string;
  timestamp: number;
  text: string;
  raw?: any;
}

/**
 * Store transcript chunk in database
 */
export const storeTranscriptChunk = async (chunk: TranscriptChunk): Promise<void> => {
  try {
    await prisma.transcript.create({
      data: {
        meetingId: chunk.meetingId,
        timestamp: chunk.timestamp,
        text: chunk.text,
        raw: chunk.raw || null,
      },
    });

    logger.debug('Transcript chunk stored', {
      meetingId: chunk.meetingId,
      timestamp: chunk.timestamp,
    });
  } catch (error: any) {
    logger.error('Store transcript chunk error', {
      error: error.message,
      chunk,
    });
    throw error;
  }
};

/**
 * Get all transcripts for a meeting
 */
export const getMeetingTranscripts = async (meetingId: string) => {
  return prisma.transcript.findMany({
    where: { meetingId },
    orderBy: { timestamp: 'asc' },
  });
};

