import { z } from 'zod';

export const ChunkSummarySchema = z.object({
  chunk_summary: z.string(),
  action_items: z.array(
    z.object({
      text: z.string(),
      assignee: z.string().nullable(),
      timestamp: z.string().nullable(),
    })
  ),
  decisions: z.array(z.string()),
  key_quotes: z.array(z.string()),
  topics: z.array(z.string()),
});

export type ChunkSummary = z.infer<typeof ChunkSummarySchema>;

export const GlobalSummarySchema = z.object({
  executive_summary: z.string(),
  top_action_items: z.array(z.string()),
  major_decisions: z.array(z.string()),
  topics_overview: z.array(z.string()),
});

export type GlobalSummary = z.infer<typeof GlobalSummarySchema>;

export interface TranscriptRow {
  id: string;
  text: string;
  timestamp: number;
}

export interface ChunkedTranscript {
  chunkId: string;
  text: string;
  startTimestamp: number;
  endTimestamp: number;
  tokenCount: number;
}

export interface ChunkSummaryResult extends ChunkSummary {
  chunkId: string;
}

export interface Highlight {
  text: string;
  timestamp: number | null;
  sourceChunkId?: string;
}

