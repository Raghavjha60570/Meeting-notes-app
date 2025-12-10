import { randomUUID } from 'crypto';
import { spawn } from 'child_process';
import logger from '../lib/logger';

export class BotUtils {
  /**
   * Generate a unique bot session ID
   */
  static generateBotId(): string {
    return `bot_${Date.now()}_${randomUUID().slice(0, 8)}`;
  }

  /**
   * Extract meeting ID from Google Meet URL
   */
  static extractMeetingId(url: string): string | null {
    try {
      const urlObj = new URL(url);
      if (urlObj.hostname === 'meet.google.com') {
        const pathParts = urlObj.pathname.split('/').filter(Boolean);
        return pathParts[0] || null; // First path segment is usually the meeting code
      }
      return null;
    } catch {
      return null;
    }
  }

  /**
   * Validate Google Meet URL format
   */
  static isValidMeetUrl(url: string): boolean {
    try {
      const urlObj = new URL(url);
      return urlObj.hostname === 'meet.google.com' &&
             urlObj.pathname.length > 1; // Must have a path
    } catch {
      return false;
    }
  }

  /**
   * Check if ffmpeg is installed and available
   */
  static async checkFfmpeg(): Promise<boolean> {
    return new Promise((resolve) => {
      const ffmpeg = spawn('ffmpeg', ['-version'], { stdio: 'pipe' });

      ffmpeg.on('close', (code) => {
        resolve(code === 0);
      });

      ffmpeg.on('error', () => {
        resolve(false);
      });

      // Timeout after 5 seconds
      setTimeout(() => {
        ffmpeg.kill();
        resolve(false);
      }, 5000);
    });
  }

  /**
   * Check if PulseAudio is available (Linux audio system)
   */
  static async checkPulseAudio(): Promise<boolean> {
    return new Promise((resolve) => {
      const pactl = spawn('pactl', ['info'], { stdio: 'pipe' });

      pactl.on('close', (code) => {
        resolve(code === 0);
      });

      pactl.on('error', () => {
        resolve(false);
      });

      setTimeout(() => {
        pactl.kill();
        resolve(false);
      }, 3000);
    });
  }

  /**
   * Get system audio devices
   */
  static async getAudioDevices(): Promise<string[]> {
    return new Promise((resolve) => {
      const pactl = spawn('pactl', ['list', 'sources'], { stdio: 'pipe' });

      let output = '';
      pactl.stdout?.on('data', (data) => {
        output += data.toString();
      });

      pactl.on('close', (code) => {
        if (code === 0) {
          const devices: string[] = [];
          const lines = output.split('\n');

          for (const line of lines) {
            if (line.includes('Name:')) {
              const name = line.split('Name:')[1]?.trim();
              if (name && !name.includes('.monitor')) { // Exclude monitor devices
                devices.push(name);
              }
            }
          }

          resolve(devices.length > 0 ? devices : ['default']);
        } else {
          resolve(['default']);
        }
      });

      pactl.on('error', () => {
        resolve(['default']);
      });

      setTimeout(() => {
        pactl.kill();
        resolve(['default']);
      }, 3000);
    });
  }

  /**
   * Sanitize meeting URL for logging
   */
  static sanitizeUrl(url: string): string {
    try {
      const urlObj = new URL(url);
      // Hide sensitive URL parameters
      const params = new URLSearchParams(urlObj.search);
      params.delete('authuser');
      params.delete('pli');
      urlObj.search = params.toString();
      return urlObj.toString();
    } catch {
      return '[INVALID_URL]';
    }
  }

  /**
   * Format duration in milliseconds to human readable
   */
  static formatDuration(ms: number): string {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);

    if (hours > 0) {
      return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${seconds % 60}s`;
    } else {
      return `${seconds}s`;
    }
  }

  /**
   * Validate bot configuration
   */
  static validateBotConfig(): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Check required environment variables
    if (!process.env.DEEPGRAM_API_KEY) {
      errors.push('DEEPGRAM_API_KEY is required');
    }

    if (process.env.GOOGLE_AUTH_TYPE === 'credentials') {
      if (!process.env.GOOGLE_EMAIL) {
        errors.push('GOOGLE_EMAIL is required for credential auth');
      }
      if (!process.env.GOOGLE_PASSWORD) {
        errors.push('GOOGLE_PASSWORD is required for credential auth');
      }
    }

    // Check audio setup
    if (!process.env.BOT_AUDIO_DEVICE) {
      logger.warn('BOT_AUDIO_DEVICE not set, using default');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Sleep utility
   */
  static sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Retry utility with exponential backoff
   */
  static async retry<T>(
    fn: () => Promise<T>,
    maxAttempts: number = 3,
    baseDelay: number = 1000
  ): Promise<T> {
    let lastError: Error;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await fn();
      } catch (error: any) {
        lastError = error;

        if (attempt === maxAttempts) {
          break;
        }

        const delay = baseDelay * Math.pow(2, attempt - 1);
        logger.debug(`Retry attempt ${attempt} failed, waiting ${delay}ms`, { error: error.message });
        await this.sleep(delay);
      }
    }

    throw lastError!;
  }

  /**
   * Clean up text for transcript processing
   */
  static cleanTranscript(text: string): string {
    return text
      .trim()
      .replace(/\s+/g, ' ') // Multiple spaces to single
      .replace(/[^\w\s.,!?-]/g, '') // Remove special chars except basic punctuation
      .substring(0, 1000); // Limit length
  }

  /**
   * Generate meeting summary ID
   */
  static generateSummaryId(meetingId: string, timestamp: Date): string {
    return `${meetingId}_${timestamp.getTime()}`;
  }

  /**
   * Check if running in Docker container
   */
  static isRunningInDocker(): boolean {
    try {
      const fs = require('fs');
      return fs.existsSync('/.dockerenv') || fs.existsSync('/proc/1/cgroup') &&
             fs.readFileSync('/proc/1/cgroup', 'utf8').includes('docker');
    } catch {
      return false;
    }
  }

  /**
   * Get system information for debugging
   */
  static async getSystemInfo(): Promise<{
    platform: string;
    nodeVersion: string;
    inDocker: boolean;
    hasFfmpeg: boolean;
    hasPulseAudio: boolean;
    audioDevices: string[];
  }> {
    const [hasFfmpeg, hasPulseAudio, audioDevices] = await Promise.all([
      this.checkFfmpeg(),
      this.checkPulseAudio(),
      this.getAudioDevices(),
    ]);

    return {
      platform: process.platform,
      nodeVersion: process.version,
      inDocker: this.isRunningInDocker(),
      hasFfmpeg,
      hasPulseAudio,
      audioDevices,
    };
  }
}

