import { get } from '../utils/fetcher';

export interface Meeting {
  id: string;
  zoomMeetingId: string;
  userId: string;
  status: 'active' | 'ended';
  startedAt: string;
  endedAt?: string;
  transcripts?: Transcript[];
  summaries?: Summary[];
}

export interface Transcript {
  id: string;
  meetingId: string;
  timestamp: number;
  text: string;
  raw?: any;
}

export interface Summary {
  id: string;
  meetingId: string;
  type: 'summary' | 'action_items' | 'topics';
  content: any;
  createdAt: string;
}

export interface GetMeetingsParams {
  userId?: string;
  status?: string;
}

/**
 * Get all meetings
 */
export async function getMeetings(params?: GetMeetingsParams): Promise<{ meetings: Meeting[] }> {
  return get<{ meetings: Meeting[] }>('/api/meetings', { params });
}

/**
 * Get meeting by ID
 */
export async function getMeetingById(id: string): Promise<{ meeting: Meeting }> {
  return get<{ meeting: Meeting }>(`/api/meetings/${id}`);
}

