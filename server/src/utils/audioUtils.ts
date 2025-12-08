import logger from '../lib/logger';

/**
 * Convert audio buffer to PCM format for Deepgram
 */
export const convertToPCM = (audioBuffer: Buffer, sampleRate: number = 16000): Buffer => {
  // This is a placeholder - actual implementation depends on input format
  // For now, we'll assume the buffer is already in PCM format
  logger.debug('Converting audio to PCM', { 
    bufferSize: audioBuffer.length, 
    sampleRate 
  });
  return audioBuffer;
};

/**
 * Validate audio format
 */
export const validateAudioFormat = (format: string): boolean => {
  const supportedFormats = ['pcm', 'wav', 'mp3', 'm4a'];
  return supportedFormats.includes(format.toLowerCase());
};

/**
 * Calculate audio duration from buffer size
 */
export const calculateDuration = (bufferSize: number, sampleRate: number = 16000, channels: number = 1): number => {
  const bytesPerSample = 2; // 16-bit PCM
  const samples = bufferSize / (bytesPerSample * channels);
  return samples / sampleRate;
};

