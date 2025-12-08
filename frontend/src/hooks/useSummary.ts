import { useQuery } from '@tanstack/react-query';
import { getSummaries } from '../api/summaries';

/**
 * Hook to fetch summaries for a meeting
 */
export function useSummary(meetingId: string) {
  return useQuery({
    queryKey: ['summaries', meetingId],
    queryFn: () => getSummaries(meetingId),
    enabled: !!meetingId,
  });
}

