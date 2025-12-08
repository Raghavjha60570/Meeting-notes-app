import { useQuery } from '@tanstack/react-query';
import { getMeetings, getMeetingById, GetMeetingsParams } from '../api/meetings';

/**
 * Hook to fetch all meetings
 */
export function useMeetings(params?: GetMeetingsParams) {
  return useQuery({
    queryKey: ['meetings', params],
    queryFn: () => getMeetings(params),
  });
}

/**
 * Hook to fetch a single meeting by ID
 */
export function useMeeting(id: string) {
  return useQuery({
    queryKey: ['meeting', id],
    queryFn: () => getMeetingById(id),
    enabled: !!id,
  });
}

