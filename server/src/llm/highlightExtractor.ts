import { ChunkSummaryResult, Highlight, TranscriptRow } from './schema';

const MIN_WORDS = 8;
const MAX_HIGHLIGHTS = 10;

const pickLongSentences = (text: string): string[] => {
  const sentences = text.split(/(?<=[.!?])\s+/);
  return sentences.filter((s) => s.trim().split(/\s+/).length >= MIN_WORDS);
};

export const extractHighlights = (
  transcripts: TranscriptRow[],
  chunkSummaries: ChunkSummaryResult[]
): Highlight[] => {
  const highlights: Highlight[] = [];

  // Prefer explicit key quotes from chunk summaries
  chunkSummaries.forEach((chunk) => {
    chunk.key_quotes.slice(0, 2).forEach((quote) => {
      highlights.push({
        text: quote,
        timestamp: null,
        sourceChunkId: chunk.chunkId,
      });
    });
  });

  // Heuristic: pick long transcript sentences as highlights
  transcripts.forEach((t) => {
    const candidates = pickLongSentences(t.text).slice(0, 1);
    candidates.forEach((c) => {
      highlights.push({
        text: c.trim(),
        timestamp: t.timestamp,
      });
    });
  });

  return highlights.slice(0, MAX_HIGHLIGHTS);
};

