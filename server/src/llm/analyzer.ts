import logger from '../lib/logger';
import prisma from '../config/db';
import { chunkTranscript } from './chunker';
import { summarizeChunk, summarizeChunksGlobal } from './summarizer';
import { extractHighlights } from './highlightExtractor';
import { generateEmbeddings } from './embeddings';
import { replaceSummaries } from '../services/summary.service';
import {
  ChunkSummaryResult,
  TranscriptRow,
} from './schema';

interface RunAnalysisOptions {
  meetingId: string;
  transcripts: TranscriptRow[];
}

export const runAnalysisPipeline = async ({ meetingId, transcripts }: RunAnalysisOptions) => {
  logger.info('LLM analysis: starting', { meetingId, transcriptCount: transcripts.length });

  // 1) Chunk transcripts
  const chunks = chunkTranscript(transcripts);
  logger.info('LLM analysis: chunking complete', {
    meetingId,
    chunkCount: chunks.length,
    tokenCounts: chunks.map((c) => c.tokenCount),
  });

  if (chunks.length === 0) {
    logger.warn('LLM analysis: no chunks produced', { meetingId });
    return;
  }

  // 2) Per-chunk summaries
  const chunkSummaries: ChunkSummaryResult[] = [];
  for (const chunk of chunks) {
    logger.info('LLM analysis: summarizing chunk', { meetingId, chunkId: chunk.chunkId, tokens: chunk.tokenCount });
    const summary = await summarizeChunk(chunk);
    chunkSummaries.push(summary);
  }

  // 3) Global summary
  const globalSummary = await summarizeChunksGlobal(chunkSummaries);
  logger.info('LLM analysis: global summary complete', { meetingId });

  // 4) Highlights
  const highlights = extractHighlights(transcripts, chunkSummaries);
  logger.info('LLM analysis: highlights extracted', { meetingId, highlightCount: highlights.length });

  // 5) Embeddings (optional storage)
  await generateEmbeddings(chunks);

  // 6) Persist summaries
  await replaceSummaries(meetingId, [
    { meetingId, type: 'summary', content: { executive_summary: globalSummary.executive_summary } },
    {
      meetingId,
      type: 'action_items',
      content: {
        top_action_items: globalSummary.top_action_items,
        chunk_action_items: chunkSummaries.flatMap((c) => c.action_items),
      },
    },
    {
      meetingId,
      type: 'decisions',
      content: {
        major_decisions: globalSummary.major_decisions,
        chunk_decisions: chunkSummaries.flatMap((c) => c.decisions),
      },
    },
    {
      meetingId,
      type: 'topics',
      content: {
        topics_overview: globalSummary.topics_overview,
        chunk_topics: chunkSummaries.flatMap((c) => c.topics),
      },
    },
    {
      meetingId,
      type: 'highlights',
      content: {
        highlights,
      },
    },
  ]);

  // 7) Mark meeting status processed
  await prisma.meeting.update({
    where: { id: meetingId },
    data: { status: 'processed' },
  });

  logger.info('LLM analysis: completed', { meetingId });
};

