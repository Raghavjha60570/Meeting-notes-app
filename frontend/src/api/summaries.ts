import { get } from '../utils/fetcher';
import { Summary } from './meetings';

/**
 * Get summaries for a meeting
 */
export async function getSummaries(meetingId: string): Promise<{ summaries: Summary[] }> {
  return get<{ summaries: Summary[] }>(`/api/meetings/${meetingId}/summaries`);
}

