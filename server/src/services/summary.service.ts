import prisma from '../config/db';
import logger from '../lib/logger';

export type SummaryType = 'summary' | 'action_items' | 'decisions' | 'topics' | 'highlights';

interface SummaryPayload {
  meetingId: string;
  type: SummaryType;
  content: any;
}

export const replaceSummaries = async (meetingId: string, items: SummaryPayload[]): Promise<void> => {
  const types = items.map((i) => i.type);

  await prisma.$transaction(async (tx) => {
    await tx.summary.deleteMany({
      where: { meetingId, type: { in: types } },
    });

    await tx.summary.createMany({
      data: items.map((item) => ({
        meetingId: item.meetingId,
        type: item.type,
        content: item.content,
      })),
    });
  });

  logger.info('Summaries replaced', {
    meetingId,
    types,
  });
};

