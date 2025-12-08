/**
 * Convert Date to Unix timestamp (seconds)
 */
export const toUnixTimestamp = (date: Date): number => {
  return Math.floor(date.getTime() / 1000);
};

/**
 * Convert Unix timestamp (seconds) to Date
 */
export const fromUnixTimestamp = (timestamp: number): Date => {
  return new Date(timestamp * 1000);
};

/**
 * Get current Unix timestamp
 */
export const getCurrentTimestamp = (): number => {
  return toUnixTimestamp(new Date());
};

/**
 * Format timestamp for display
 */
export const formatTimestamp = (timestamp: number): string => {
  const date = fromUnixTimestamp(timestamp);
  return date.toISOString();
};

