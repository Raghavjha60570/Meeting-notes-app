import OpenAI from 'openai';
import env from '../config/env';
import logger from '../lib/logger';
import { CHUNK_SUMMARY_PROMPT, GLOBAL_SUMMARY_PROMPT } from './prompts';
import {
  ChunkedTranscript,
  ChunkSummary,
  ChunkSummaryResult,
  ChunkSummarySchema,
  GlobalSummary,
  GlobalSummarySchema,
} from './schema';

const openai = new OpenAI({
  apiKey: env.OPENAI_API_KEY,
});

const MAX_RETRIES = 3;

type LlmResponse = {
  parsed: ChunkSummary | GlobalSummary;
  raw: string;
};

const callLlmWithValidation = async <T>(
  prompt: string,
  model: string,
  schema: { parse: (input: unknown) => T },
  input: string
): Promise<LlmResponse> => {
  if (!env.OPENAI_API_KEY) {
    throw new Error('OPENAI_API_KEY is not set. Cannot run LLM summarization.');
  }

  let attempt = 0;
  let lastError: unknown;

  while (attempt < MAX_RETRIES) {
    try {
      // Add retry instruction if this is a retry
      const systemPrompt =
        attempt > 0
          ? `${prompt}\n\nPlease correct your JSON. The previous response failed schema validation.`
          : prompt;

      const completion = await openai.chat.completions.create({
        model,
        temperature: 0.2,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `TRANSCRIPT INPUT:\n${input}` },
        ],
        response_format: { type: 'json_object' },
      });

      const content = completion.choices[0].message?.content ?? '';
      const parsed = schema.parse(JSON.parse(content));
      return { parsed, raw: content };
    } catch (error: any) {
      attempt += 1;
      lastError = error;
      logger.warn('LLM validation failed, retrying', {
        attempt,
        maxRetries: MAX_RETRIES,
        error: error?.message,
      });

      // If this was the last attempt, throw the error
      if (attempt >= MAX_RETRIES) {
        logger.error('LLM validation failed after max retries', {
          error: error?.message,
          rawResponse: error?.response?.data,
        });
        throw new Error(
          `LLM validation failed after ${MAX_RETRIES} attempts: ${error?.message || 'Unknown error'}`
        );
      }
    }
  }

  throw lastError || new Error('LLM validation failed');
};

export const summarizeChunk = async (chunk: ChunkedTranscript): Promise<ChunkSummaryResult> => {
  const { parsed } = await callLlmWithValidation<ChunkSummary>(
    `${CHUNK_SUMMARY_PROMPT}\nIf schema validation fails, correct JSON and resend.`,
    env.OPENAI_MODEL,
    ChunkSummarySchema,
    chunk.text
  );

  return { ...parsed, chunkId: chunk.chunkId };
};

export const summarizeChunksGlobal = async (
  chunkSummaries: ChunkSummaryResult[]
): Promise<GlobalSummary> => {
  const input = chunkSummaries
    .map((c, idx) => `Chunk ${idx + 1} (${c.chunkId}): ${c.chunk_summary}`)
    .join('\n');

  const { parsed } = await callLlmWithValidation<GlobalSummary>(
    `${GLOBAL_SUMMARY_PROMPT}\nIf schema validation fails, correct JSON and resend.`,
    env.OPENAI_MODEL,
    GlobalSummarySchema,
    input
  );

  return parsed;
};


