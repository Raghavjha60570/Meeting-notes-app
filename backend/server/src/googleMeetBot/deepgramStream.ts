import { createClient, LiveTranscriptionEvents, LiveClient } from '@deepgram/sdk';
import { EventEmitter } from 'events';
import env from '../config/env';
import logger from '../lib/logger';

export interface TranscriptData {
  transcript: string;
  confidence: number;
  start: number;
  duration: number;
  is_final: boolean;
  words?: Array<{
    word: string;
    start: number;
    end: number;
    confidence: number;
  }>;
}

export class DeepgramStream extends EventEmitter {
  private client: LiveClient | null = null;
  private isConnected: boolean = false;
  private meetingId: string;
  private reconnectAttempts: number = 0;
  private maxReconnectAttempts: number = 5;
  private reconnectDelay: number = 1000;

  constructor(meetingId: string) {
    super();
    this.meetingId = meetingId;
  }

  /**
   * Start Deepgram WebSocket connection
   */
  async start(): Promise<void> {
    if (this.isConnected) {
      throw new Error('Deepgram stream already connected');
    }

    try {
      logger.info('Starting Deepgram stream', { meetingId: this.meetingId });

      // Create Deepgram client
      const deepgram = createClient(env.DEEPGRAM_API_KEY);

      // Create live transcription client
      this.client = deepgram.listen.live({
        model: 'nova-2',
        language: 'en-US',
        smart_format: true,
        punctuate: true,
        interim_results: true,
        endpointing: 300,
        encoding: 'linear16',
        sample_rate: 16000,
        channels: 1,
      });

      // Set up event handlers
      this.setupEventHandlers();

      // Wait for connection
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error('Deepgram connection timeout'));
        }, 10000);

        this.client?.on(LiveTranscriptionEvents.Open, () => {
          clearTimeout(timeout);
          this.isConnected = true;
          this.reconnectAttempts = 0;
          logger.info('Deepgram stream connected', { meetingId: this.meetingId });
          resolve();
        });

        this.client?.on(LiveTranscriptionEvents.Error, (error) => {
          clearTimeout(timeout);
          logger.error('Deepgram connection error', { meetingId: this.meetingId, error: error.message });
          reject(error);
        });
      });

    } catch (error: any) {
      logger.error('Failed to start Deepgram stream', { meetingId: this.meetingId, error: error.message });
      await this.stop();
      throw error;
    }
  }

  /**
   * Send audio data to Deepgram
   */
  sendAudio(audioData: Buffer): void {
    if (!this.isConnected || !this.client) {
      logger.warn('Cannot send audio: Deepgram not connected', { meetingId: this.meetingId });
      return;
    }

    try {
      this.client.send(audioData);
    } catch (error: any) {
      logger.error('Failed to send audio to Deepgram', {
        meetingId: this.meetingId,
        error: error.message
      });
    }
  }

  /**
   * Stop Deepgram stream
   */
  async stop(): Promise<void> {
    if (!this.client) {
      return;
    }

    logger.info('Stopping Deepgram stream', { meetingId: this.meetingId });

    try {
      this.client.finish();
      this.isConnected = false;
      this.client = null;
    } catch (error: any) {
      logger.error('Error stopping Deepgram stream', {
        meetingId: this.meetingId,
        error: error.message
      });
    }
  }

  /**
   * Check if stream is connected
   */
  isConnected(): boolean {
    return this.isConnected;
  }

  /**
   * Set up Deepgram event handlers
   */
  private setupEventHandlers(): void {
    if (!this.client) return;

    // Transcript received
    this.client.on(LiveTranscriptionEvents.Transcript, (data) => {
      try {
        const transcriptData = data as TranscriptData;

        if (transcriptData.transcript && transcriptData.transcript.trim()) {
          logger.debug('Received transcript', {
            meetingId: this.meetingId,
            transcript: transcriptData.transcript,
            confidence: transcriptData.confidence,
            isFinal: transcriptData.is_final
          });

          this.emit('transcript', {
            meetingId: this.meetingId,
            transcript: transcriptData.transcript,
            confidence: transcriptData.confidence,
            start: transcriptData.start,
            duration: transcriptData.duration,
            isFinal: transcriptData.is_final,
            words: transcriptData.words,
            timestamp: new Date(),
          });
        }
      } catch (error: any) {
        logger.error('Error processing transcript', {
          meetingId: this.meetingId,
          error: error.message
        });
      }
    });

    // Connection opened
    this.client.on(LiveTranscriptionEvents.Open, () => {
      logger.info('Deepgram connection opened', { meetingId: this.meetingId });
      this.emit('connected');
    });

    // Connection closed
    this.client.on(LiveTranscriptionEvents.Close, () => {
      logger.info('Deepgram connection closed', { meetingId: this.meetingId });
      this.isConnected = false;
      this.emit('disconnected');
    });

    // Connection error
    this.client.on(LiveTranscriptionEvents.Error, (error) => {
      logger.error('Deepgram stream error', {
        meetingId: this.meetingId,
        error: error.message
      });

      this.isConnected = false;
      this.emit('error', error);

      // Attempt reconnection
      this.attemptReconnect();
    });

    // Metadata (utterance start/end)
    this.client.on(LiveTranscriptionEvents.Metadata, (metadata) => {
      logger.debug('Deepgram metadata', {
        meetingId: this.meetingId,
        metadata
      });

      this.emit('metadata', metadata);
    });
  }

  /**
   * Attempt to reconnect after error
   */
  private async attemptReconnect(): Promise<void> {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      logger.error('Max reconnection attempts reached', {
        meetingId: this.meetingId,
        attempts: this.reconnectAttempts
      });
      this.emit('max-reconnects-reached');
      return;
    }

    this.reconnectAttempts++;
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1); // Exponential backoff

    logger.info('Attempting to reconnect to Deepgram', {
      meetingId: this.meetingId,
      attempt: this.reconnectAttempts,
      delay
    });

    setTimeout(async () => {
      try {
        await this.start();
        logger.info('Successfully reconnected to Deepgram', { meetingId: this.meetingId });
      } catch (error: any) {
        logger.error('Reconnection failed', {
          meetingId: this.meetingId,
          attempt: this.reconnectAttempts,
          error: error.message
        });

        // Continue attempting reconnection
        this.attemptReconnect();
      }
    }, delay);
  }

  /**
   * Get connection statistics
   */
  getStats(): {
    connected: boolean;
    reconnectAttempts: number;
    meetingId: string;
  } {
    return {
      connected: this.isConnected,
      reconnectAttempts: this.reconnectAttempts,
      meetingId: this.meetingId,
    };
  }

  /**
   * Reset reconnect attempts counter
   */
  resetReconnectAttempts(): void {
    this.reconnectAttempts = 0;
  }
}

