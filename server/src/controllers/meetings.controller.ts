import { Request, Response } from 'express';
import prisma from '../config/db';
import logger from '../lib/logger';

export const getMeetings = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId, status } = req.query;

    const where: any = {};
    if (userId) where.userId = userId as string;
    if (status) where.status = status as string;

    const meetings = await prisma.meeting.findMany({
      where,
      orderBy: { startedAt: 'desc' },
      include: {
        transcripts: {
          orderBy: { timestamp: 'asc' },
        },
        summaries: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    res.json({ meetings });
  } catch (error: any) {
    logger.error('Get meetings error', { error: error.message });
    res.status(500).json({ error: 'Failed to fetch meetings' });
  }
};

export const getMeetingById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const meeting = await prisma.meeting.findUnique({
      where: { id },
      include: {
        transcripts: {
          orderBy: { timestamp: 'asc' },
        },
        summaries: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!meeting) {
      res.status(404).json({ error: 'Meeting not found' });
      return;
    }

    res.json({ meeting });
  } catch (error: any) {
    logger.error('Get meeting by id error', { error: error.message });
    res.status(500).json({ error: 'Failed to fetch meeting' });
  }
};

export const getTranscript = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const transcripts = await prisma.transcript.findMany({
      where: { meetingId: id },
      orderBy: { timestamp: 'asc' },
    });

    res.json({ transcripts });
  } catch (error: any) {
    logger.error('Get transcript error', { error: error.message });
    res.status(500).json({ error: 'Failed to fetch transcript' });
  }
};

