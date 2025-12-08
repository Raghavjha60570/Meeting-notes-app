import { useQuery } from '@tanstack/react-query';
import { getTranscript } from '../api/transcripts';

/**
 * Hook to fetch transcript for a meeting
 */
export function useTranscript(meetingId: string) {
  return useQuery({
    queryKey: ['transcript', meetingId],
    queryFn: () => getTranscript(meetingId),
    enabled: !!meetingId,
  });
}

