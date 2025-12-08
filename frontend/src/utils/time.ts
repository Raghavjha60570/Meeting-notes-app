import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import duration from 'dayjs/plugin/duration';

dayjs.extend(relativeTime);
dayjs.extend(duration);

/**
 * Format a timestamp to a readable date string
 */
export function formatDate(timestamp: number | string | Date): string {
  return dayjs(timestamp).format('MMM D, YYYY');
}

/**
 * Format a timestamp to a readable date and time string
 */
export function formatDateTime(timestamp: number | string | Date): string {
  return dayjs(timestamp).format('MMM D, YYYY h:mm A');
}

/**
 * Get relative time (e.g., "2 hours ago")
 */
export function getRelativeTime(timestamp: number | string | Date): string {
  return dayjs(timestamp).fromNow();
}

/**
 * Format duration in seconds to readable string (e.g., "1h 23m")
 */
export function formatDuration(seconds: number): string {
  const dur = dayjs.duration(seconds, 'seconds');
  const hours = Math.floor(dur.asHours());
  const minutes = dur.minutes();
  const secs = dur.seconds();

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  if (minutes > 0) {
    return `${minutes}m ${secs}s`;
  }
  return `${secs}s`;
}

/**
 * Format timestamp for transcript display (MM:SS)
 */
export function formatTranscriptTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

