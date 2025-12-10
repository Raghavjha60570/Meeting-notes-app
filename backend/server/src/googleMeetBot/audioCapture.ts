import { spawn, ChildProcess } from 'child_process';
import { EventEmitter } from 'events';
import env from '../config/env';
import logger from '../lib/logger';

export class AudioCapture extends EventEmitter {
  private ffmpegProcess: ChildProcess | null = null;
  private isCapturing: boolean = false;
  private audioDevice: string;

  constructor(audioDevice: string = env.BOT_AUDIO_DEVICE || 'default') {
    super();
    this.audioDevice = audioDevice;
  }

  /**
   * Start audio capture using ffmpeg
   */
  async start(): Promise<void> {
    if (this.isCapturing) {
      throw new Error('Audio capture already running');
    }

    try {
      logger.info('Starting audio capture with ffmpeg', { device: this.audioDevice });

      // FFmpeg command to capture audio and output PCM
      const ffmpegArgs = [
        '-f', 'pulse',           // PulseAudio input
        '-i', this.audioDevice,  // Audio device
        '-acodec', 'pcm_s16le', // PCM 16-bit little-endian
        '-ar', '16000',         // 16kHz sample rate (Deepgram requirement)
        '-ac', '1',             // Mono channel
        '-f', 'data',           // Raw data output
        '-hide_banner',
        '-loglevel', 'error',
        'pipe:1'                // Output to stdout
      ];

      this.ffmpegProcess = spawn('ffmpeg', ffmpegArgs, {
        stdio: ['pipe', 'pipe', 'pipe'],
      });

      if (!this.ffmpegProcess.stdout || !this.ffmpegProcess.stderr) {
        throw new Error('Failed to create FFmpeg stdio pipes');
      }

      // Handle FFmpeg output
      this.ffmpegProcess.stdout.on('data', (chunk: Buffer) => {
        if (this.isCapturing) {
          this.emit('audio-data', chunk);
        }
      });

      // Handle FFmpeg errors
      this.ffmpegProcess.stderr.on('data', (data: Buffer) => {
        const errorMessage = data.toString();
        if (errorMessage.includes('error') || errorMessage.includes('failed')) {
          logger.error('FFmpeg error', { error: errorMessage });
        }
      });

      // Handle process events
      this.ffmpegProcess.on('close', (code) => {
        logger.info('FFmpeg process closed', { code });
        this.isCapturing = false;
        this.emit('stopped', code);
      });

      this.ffmpegProcess.on('error', (error) => {
        logger.error('FFmpeg process error', { error: error.message });
        this.isCapturing = false;
        this.emit('error', error);
      });

      // Wait for FFmpeg to start successfully
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error('FFmpeg startup timeout'));
        }, 5000);

        this.ffmpegProcess?.once('spawn', () => {
          clearTimeout(timeout);
          this.isCapturing = true;
          logger.info('Audio capture started successfully');
          resolve();
        });
      });

    } catch (error: any) {
      logger.error('Failed to start audio capture', { error: error.message });
      await this.stop();
      throw error;
    }
  }

  /**
   * Stop audio capture
   */
  async stop(): Promise<void> {
    if (!this.isCapturing || !this.ffmpegProcess) {
      return;
    }

    logger.info('Stopping audio capture');

    this.isCapturing = false;

    // Gracefully terminate FFmpeg
    if (this.ffmpegProcess && !this.ffmpegProcess.killed) {
      this.ffmpegProcess.kill('SIGTERM');

      // Force kill after timeout
      setTimeout(() => {
        if (this.ffmpegProcess && !this.ffmpegProcess.killed) {
          this.ffmpegProcess.kill('SIGKILL');
        }
      }, 5000);
    }

    this.ffmpegProcess = null;
  }

  /**
   * Check if audio capture is running
   */
  isRunning(): boolean {
    return this.isCapturing && this.ffmpegProcess !== null && !this.ffmpegProcess.killed;
  }

  /**
   * Get audio device info
   */
  getAudioDevice(): string {
    return this.audioDevice;
  }

  /**
   * Set audio device
   */
  setAudioDevice(device: string): void {
    if (this.isCapturing) {
      throw new Error('Cannot change audio device while capturing');
    }
    this.audioDevice = device;
  }

  /**
   * Test audio device availability
   */
  async testAudioDevice(): Promise<boolean> {
    return new Promise((resolve) => {
      const testProcess = spawn('ffmpeg', [
        '-f', 'pulse',
        '-i', this.audioDevice,
        '-t', '1',  // Test for 1 second
        '-f', 'null',
        '-'
      ], { stdio: 'pipe' });

      let hasError = false;

      testProcess.on('error', () => {
        hasError = true;
        resolve(false);
      });

      testProcess.on('close', (code) => {
        resolve(!hasError && code === 0);
      });

      // Timeout after 5 seconds
      setTimeout(() => {
        testProcess.kill();
        resolve(false);
      }, 5000);
    });
  }

  /**
   * Get available audio devices (PulseAudio)
   */
  static async getAvailableDevices(): Promise<string[]> {
    return new Promise((resolve) => {
      const pactl = spawn('pactl', ['list', 'sources'], { stdio: 'pipe' });

      let output = '';
      pactl.stdout?.on('data', (data) => {
        output += data.toString();
      });

      pactl.on('close', () => {
        const devices: string[] = [];
        const lines = output.split('\n');
        let currentDevice = '';

        for (const line of lines) {
          if (line.includes('Source #')) {
            if (currentDevice) {
              devices.push(currentDevice);
            }
            currentDevice = line.split('#')[1]?.trim() || '';
          } else if (line.includes('Name:') && currentDevice) {
            const name = line.split('Name:')[1]?.trim();
            if (name) {
              devices.push(name);
            }
          }
        }

        if (currentDevice) {
          devices.push(currentDevice);
        }

        resolve(devices.length > 0 ? devices : ['default']);
      });

      pactl.on('error', () => {
        // If pactl fails, return default devices
        resolve(['default', 'alsa_output.pci-0000_00_1b.0.analog-stereo.monitor']);
      });

      setTimeout(() => {
        pactl.kill();
        resolve(['default']);
      }, 3000);
    });
  }
}

