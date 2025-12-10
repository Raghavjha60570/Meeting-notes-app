import { encode, decode } from 'gpt-tokenizer';
import { ChunkedTranscript, TranscriptRow } from './schema';

const TARGET_TOKENS = 2500;
const MAX_TOKENS = 3000;
const OVERLAP_TOKENS = 200;

const countTokens = (text: string): number => encode(text).length;

const buildTextFromTokens = (tokens: number[]): string => decode(tokens);

export const chunkTranscript = (transcripts: TranscriptRow[]): ChunkedTranscript[] => {
  const chunks: ChunkedTranscript[] = [];

  if (transcripts.length === 0) {
    return chunks;
  }

  let currentTokens: number[] = [];
  let currentStartTimestamp = transcripts[0]?.timestamp ?? 0;
  let currentEndTimestamp = transcripts[0]?.timestamp ?? 0;

  const flushChunk = () => {
    if (currentTokens.length === 0) return;
    const text = buildTextFromTokens(currentTokens);
    chunks.push({
      chunkId: `chunk-${chunks.length + 1}`,
      text,
      startTimestamp: currentStartTimestamp,
      endTimestamp: currentEndTimestamp,
      tokenCount: currentTokens.length,
    });
  };

  for (let i = 0; i < transcripts.length; i += 1) {
    const t = transcripts[i];
    currentEndTimestamp = t.timestamp;

    const tokensToAdd = encode(` ${t.text}`);
    const projectedLength = currentTokens.length + tokensToAdd.length;

    if (projectedLength > MAX_TOKENS && currentTokens.length >= TARGET_TOKENS) {
      flushChunk();

      // Start new chunk with overlap
      const overlap = currentTokens.slice(-OVERLAP_TOKENS);
      currentTokens = [...overlap];
      const prevTimestamp = transcripts[Math.max(i - 1, 0)].timestamp;
      currentStartTimestamp = prevTimestamp;
    }

    currentTokens = [...currentTokens, ...tokensToAdd];
  }

  // Flush remaining tokens
  flushChunk();

  return chunks;
};

