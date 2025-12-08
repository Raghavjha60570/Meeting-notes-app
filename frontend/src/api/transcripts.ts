import { get } from '../utils/fetcher';
import { Transcript } from './meetings';

/**
 * Get transcript for a meeting
 */
export async function getTranscript(meetingId: string): Promise<{ transcripts: Transcript[] }> {
  return get<{ transcripts: Transcript[] }>(`/api/meetings/${meetingId}/transcript`);
}

