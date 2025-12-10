import { chromium, Browser, Page, BrowserContext } from 'playwright';
import { EventEmitter } from 'events';
import env from '../config/env';
import logger from '../lib/logger';
import { BotBrowser } from './browser';
import { AudioCapture } from './audioCapture';
import { DeepgramStream } from './deepgramStream';
import { GoogleLogin } from './login';
import { EventDetector } from './events';
import { BotUtils } from './utils';

export interface BotSession {
  id: string;
  meetingId: string;
  meetingUrl: string;
  status: 'starting' | 'joining' | 'connected' | 'recording' | 'ended' | 'error';
  startTime: Date;
  browser?: Browser;
  context?: BrowserContext;
  page?: Page;
  audioCapture?: AudioCapture;
  deepgramStream?: DeepgramStream;
  eventDetector?: EventDetector;
}

export class GoogleMeetBotLauncher extends EventEmitter {
  private activeBots: Map<string, BotSession> = new Map();
  private browserInstance: BotBrowser;

  constructor() {
    super();
    this.browserInstance = new BotBrowser();
  }

  /**
   * Launch a new Google Meet bot session
   */
  async launchBot(meetingUrl: string, meetingId: string): Promise<BotSession> {
    const botId = `bot_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    logger.info('Starting Google Meet bot', { botId, meetingId, meetingUrl });

    const session: BotSession = {
      id: botId,
      meetingId,
      meetingUrl,
      status: 'starting',
      startTime: new Date(),
    };

    this.activeBots.set(botId, session);

    try {
      // Launch browser with audio capabilities
      const { browser, context, page } = await this.browserInstance.launch();
      session.browser = browser;
      session.context = context;
      session.page = page;

      // Initialize components
      const loginHandler = new GoogleLogin(context, page);
      const audioCapture = new AudioCapture();
      const deepgramStream = new DeepgramStream(meetingId);
      const eventDetector = new EventDetector(page);

      session.audioCapture = audioCapture;
      session.deepgramStream = deepgramStream;
      session.eventDetector = eventDetector;

      // Login to Google (if needed)
      await loginHandler.ensureAuthenticated();

      // Navigate to meeting
      session.status = 'joining';
      await page.goto(meetingUrl, { waitUntil: 'networkidle' });

      // Wait for meeting page to load
      await page.waitForSelector('[data-meeting-title], [aria-label*="meeting"]', { timeout: 10000 });

      // Join meeting (disable camera/microphone)
      await this.joinMeeting(page);

      // Start audio capture and streaming
      session.status = 'connected';
      await this.startRecording(session);

      // Set up event detection
      eventDetector.on('meeting-ended', () => this.handleMeetingEnd(session));
      eventDetector.on('bot-kicked', () => this.handleBotKicked(session));
      eventDetector.on('network-error', () => this.handleNetworkError(session));
      eventDetector.on('participant-joined', (data) => this.handleParticipantEvent(session, 'joined', data));
      eventDetector.on('participant-left', (data) => this.handleParticipantEvent(session, 'left', data));

      await eventDetector.startMonitoring();

      logger.info('Google Meet bot successfully joined and recording', { botId, meetingId });

      return session;

    } catch (error: any) {
      logger.error('Failed to launch Google Meet bot', { botId, meetingId, error: error.message });
      session.status = 'error';
      await this.cleanupSession(session);
      throw error;
    }
  }

  /**
   * Stop a bot session
   */
  async stopBot(botId: string): Promise<void> {
    const session = this.activeBots.get(botId);
    if (!session) {
      throw new Error(`Bot session ${botId} not found`);
    }

    logger.info('Stopping Google Meet bot', { botId, meetingId: session.meetingId });
    await this.cleanupSession(session);
  }

  /**
   * Get bot status
   */
  getBotStatus(botId: string): BotSession | null {
    return this.activeBots.get(botId) || null;
  }

  /**
   * Get all active bots
   */
  getActiveBots(): BotSession[] {
    return Array.from(this.activeBots.values());
  }

  /**
   * Join the Google Meet meeting
   */
  private async joinMeeting(page: Page): Promise<void> {
    try {
      // Wait for join options to appear
      await page.waitForSelector('[aria-label*="Join now"], [data-tooltip*="Join now"]', { timeout: 15000 });

      // Turn off camera and microphone
      const cameraButton = page.locator('[aria-label*="Turn off camera"], [data-tooltip*="camera"]').first();
      const micButton = page.locator('[aria-label*="Turn off microphone"], [data-tooltip*="microphone"]').first();

      try {
        await cameraButton.click({ timeout: 2000 });
      } catch {
        logger.debug('Camera button not found or already disabled');
      }

      try {
        await micButton.click({ timeout: 2000 });
      } catch {
        logger.debug('Microphone button not found or already disabled');
      }

      // Click "Join now"
      const joinButton = page.locator('[aria-label*="Join now"], [data-tooltip*="Join now"]').first();
      await joinButton.click();

      // Wait for meeting to start
      await page.waitForSelector('[data-participant-id], [aria-label*="You are in the meeting"]', { timeout: 10000 });

      logger.info('Successfully joined Google Meet');

    } catch (error: any) {
      logger.error('Failed to join Google Meet', { error: error.message });
      throw error;
    }
  }

  /**
   * Start audio recording and streaming
   */
  private async startRecording(session: BotSession): Promise<void> {
    if (!session.audioCapture || !session.deepgramStream || !session.page) {
      throw new Error('Session components not initialized');
    }

    try {
      // Start audio capture
      await session.audioCapture.start();

      // Start Deepgram streaming
      await session.deepgramStream.start();

      // Connect audio to Deepgram
      session.audioCapture.on('audio-data', (audioData: Buffer) => {
        session.deepgramStream?.sendAudio(audioData);
      });

      session.deepgramStream.on('transcript', (transcript: any) => {
        this.handleTranscript(session, transcript);
      });

      session.status = 'recording';
      logger.info('Audio recording and streaming started', { botId: session.id });

    } catch (error: any) {
      logger.error('Failed to start recording', { botId: session.id, error: error.message });
      throw error;
    }
  }

  /**
   * Handle transcript from Deepgram
   */
  private handleTranscript(session: BotSession, transcript: any): void {
    logger.debug('Received transcript', { botId: session.id, transcript });

    // Emit transcript event for queue processing
    this.emit('transcript', {
      botId: session.id,
      meetingId: session.meetingId,
      transcript,
      timestamp: new Date(),
    });
  }

  /**
   * Handle meeting end
   */
  private async handleMeetingEnd(session: BotSession): Promise<void> {
    logger.info('Meeting ended', { botId: session.id, meetingId: session.meetingId });
    session.status = 'ended';
    await this.cleanupSession(session);
    this.emit('meeting-ended', { botId: session.id, meetingId: session.meetingId });
  }

  /**
   * Handle bot being kicked
   */
  private async handleBotKicked(session: BotSession): Promise<void> {
    logger.warn('Bot was kicked from meeting', { botId: session.id, meetingId: session.meetingId });
    session.status = 'ended';
    await this.cleanupSession(session);
    this.emit('bot-kicked', { botId: session.id, meetingId: session.meetingId });
  }

  /**
   * Handle network error
   */
  private async handleNetworkError(session: BotSession): Promise<void> {
    logger.warn('Network error detected', { botId: session.id, meetingId: session.meetingId });

    // Attempt to reconnect
    try {
      await this.attemptReconnect(session);
    } catch (error) {
      logger.error('Failed to reconnect, ending session', { botId: session.id, error: error.message });
      session.status = 'error';
      await this.cleanupSession(session);
      this.emit('network-error', { botId: session.id, meetingId: session.meetingId });
    }
  }

  /**
   * Handle participant events
   */
  private handleParticipantEvent(session: BotSession, event: 'joined' | 'left', data: any): void {
    this.emit('participant-event', {
      botId: session.id,
      meetingId: session.meetingId,
      event,
      data,
      timestamp: new Date(),
    });
  }

  /**
   * Attempt to reconnect after network error
   */
  private async attemptReconnect(session: BotSession): Promise<void> {
    if (!session.page) return;

    logger.info('Attempting to reconnect', { botId: session.id });

    // Refresh the page
    await session.page.reload({ waitUntil: 'networkidle' });

    // Wait and check if meeting is still active
    await new Promise(resolve => setTimeout(resolve, 3000));

    const isInMeeting = await session.page.$('[data-participant-id]');
    if (!isInMeeting) {
      throw new Error('Reconnection failed - not in meeting');
    }

    logger.info('Successfully reconnected', { botId: session.id });
  }

  /**
   * Clean up bot session
   */
  private async cleanupSession(session: BotSession): Promise<void> {
    try {
      // Stop components
      if (session.audioCapture) {
        await session.audioCapture.stop();
      }

      if (session.deepgramStream) {
        await session.deepgramStream.stop();
      }

      if (session.eventDetector) {
        await session.eventDetector.stopMonitoring();
      }

      // Close browser
      if (session.browser) {
        await session.browser.close();
      }

      // Remove from active bots
      this.activeBots.delete(session.id);

      logger.info('Bot session cleaned up', { botId: session.id });

    } catch (error: any) {
      logger.error('Error during cleanup', { botId: session.id, error: error.message });
    }
  }

  /**
   * Graceful shutdown
   */
  async shutdown(): Promise<void> {
    logger.info('Shutting down Google Meet Bot Launcher');

    const cleanupPromises = Array.from(this.activeBots.values()).map(session =>
      this.cleanupSession(session)
    );

    await Promise.all(cleanupPromises);
    logger.info('All bot sessions cleaned up');
  }
}

// Export singleton instance
export const googleMeetBot = new GoogleMeetBotLauncher();

