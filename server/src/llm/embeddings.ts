import OpenAI from 'openai';
import env from '../config/env';
import logger from '../lib/logger';
import { ChunkedTranscript } from './schema';

const openai = new OpenAI({
  apiKey: env.OPENAI_API_KEY,
});

export interface EmbeddingResult {
  chunkId: string;
  embedding: number[];
}

export const generateEmbeddings = async (chunks: ChunkedTranscript[]): Promise<EmbeddingResult[]> => {
  if (!env.OPENAI_API_KEY) {
    logger.warn('OPENAI_API_KEY not set, skipping embeddings generation');
    return [];
  }

  const results: EmbeddingResult[] = [];

  for (const chunk of chunks) {
    const response = await openai.embeddings.create({
      input: chunk.text,
      model: env.OPENAI_EMBEDDING_MODEL,
    });

    const vector = response.data[0]?.embedding ?? [];
    results.push({ chunkId: chunk.chunkId, embedding: vector });
  }

  logger.info('Embeddings generated', { count: results.length });
  return results;
};

