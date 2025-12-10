import { Page } from 'playwright';
import { EventEmitter } from 'events';
import logger from '../lib/logger';

export interface ParticipantEvent {
  id: string;
  name?: string;
  timestamp: Date;
}

export class EventDetector extends EventEmitter {
  private page: Page;
  private isMonitoring: boolean = false;
  private monitoringInterval: NodeJS.Timeout | null = null;
  private lastParticipantCount: number = 0;
  private knownParticipants: Set<string> = new Set();

  constructor(page: Page) {
    super();
    this.page = page;
  }

  /**
   * Start monitoring for meeting events
   */
  async startMonitoring(): Promise<void> {
    if (this.isMonitoring) {
      return;
    }

    logger.info('Starting event monitoring');

    this.isMonitoring = true;

    // Monitor for various events
    this.setupEventListeners();

    // Periodic checks for state changes
    this.monitoringInterval = setInterval(() => {
      this.checkMeetingState();
    }, 5000);

    // Initial state check
    await this.checkMeetingState();
  }

  /**
   * Stop monitoring
   */
  async stopMonitoring(): Promise<void> {
    if (!this.isMonitoring) {
      return;
    }

    logger.info('Stopping event monitoring');

    this.isMonitoring = false;

    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }

    this.removeAllListeners();
  }

  /**
   * Setup event listeners for DOM changes and user interactions
   */
  private setupEventListeners(): void {
    try {
      // Monitor for participant changes
      this.page.on('domcontentloaded', () => {
        this.checkParticipantChanges();
      });

      // Monitor for network errors
      this.page.on('response', (response) => {
        if (response.status() >= 400) {
          logger.warn('HTTP error in meeting', { status: response.status(), url: response.url() });
        }
      });

      // Monitor for page crashes or unloads
      this.page.on('close', () => {
        logger.warn('Meeting page closed unexpectedly');
        this.emit('meeting-ended');
      });

      // Monitor console for meeting-related messages
      this.page.on('console', (msg) => {
        const text = msg.text();

        // Check for meeting end indicators
        if (text.includes('meeting ended') || text.includes('call ended') || text.includes('meeting finished')) {
          logger.info('Meeting end detected from console');
          this.emit('meeting-ended');
        }

        // Check for bot removal
        if (text.includes('removed') || text.includes('kicked') || text.includes('no longer in meeting')) {
          logger.warn('Bot appears to have been removed from meeting');
          this.emit('bot-kicked');
        }

        // Check for connection issues
        if (text.includes('reconnecting') || text.includes('connection lost') || text.includes('network error')) {
          logger.warn('Network connectivity issue detected');
          this.emit('network-error');
        }
      });

      logger.debug('Event listeners setup completed');

    } catch (error: any) {
      logger.error('Failed to setup event listeners', { error: error.message });
    }
  }

  /**
   * Check current meeting state
   */
  private async checkMeetingState(): Promise<void> {
    if (!this.isMonitoring) return;

    try {
      const meetingState = await this.page.evaluate(() => {
        // Check if we're still in a meeting
        const meetingContainer = document.querySelector('[data-meeting-id], [aria-label*="meeting"]');
        const participantGrid = document.querySelector('[data-participant-id]');
        const hangupButton = document.querySelector('[aria-label*="hang up"], [data-tooltip*="end call"]');

        // Check for meeting end indicators
        const meetingEndedText = Array.from(document.querySelectorAll('*')).find(el =>
          el.textContent?.toLowerCase().includes('meeting ended') ||
          el.textContent?.toLowerCase().includes('call ended')
        );

        // Check for bot removal indicators
        const removedText = Array.from(document.querySelectorAll('*')).find(el =>
          el.textContent?.toLowerCase().includes('you were removed') ||
          el.textContent?.toLowerCase().includes('no longer in meeting')
        );

        // Check for connection issues
        const connectionIssue = document.querySelector('[aria-label*="reconnecting"], [data-tooltip*="connection"]');

        return {
          inMeeting: !!(meetingContainer || participantGrid),
          canHangup: !!hangupButton,
          meetingEnded: !!meetingEndedText,
          botRemoved: !!removedText,
          connectionIssue: !!connectionIssue,
          url: window.location.href,
        };
      });

      // Emit events based on state
      if (meetingState.meetingEnded || !meetingState.inMeeting) {
        logger.info('Meeting ended detected');
        this.emit('meeting-ended');
        return;
      }

      if (meetingState.botRemoved) {
        logger.warn('Bot removal detected');
        this.emit('bot-kicked');
        return;
      }

      if (meetingState.connectionIssue) {
        logger.warn('Connection issue detected');
        this.emit('network-error');
        return;
      }

      // Check participant changes
      await this.checkParticipantChanges();

    } catch (error: any) {
      logger.error('Error checking meeting state', { error: error.message });
      this.emit('network-error');
    }
  }

  /**
   * Check for participant join/leave events
   */
  private async checkParticipantChanges(): Promise<void> {
    try {
      const participants = await this.page.evaluate(() => {
        const participantElements = document.querySelectorAll('[data-participant-id]');
        return Array.from(participantElements).map(el => ({
          id: el.getAttribute('data-participant-id') || '',
          name: el.getAttribute('data-participant-name') ||
                el.querySelector('[aria-label]')?.getAttribute('aria-label') || 'Unknown',
        })).filter(p => p.id);
      });

      const currentCount = participants.length;

      // Detect participant changes
      if (currentCount !== this.lastParticipantCount) {
        logger.debug('Participant count changed', {
          from: this.lastParticipantCount,
          to: currentCount
        });

        // Find new participants
        const newParticipants = participants.filter(p => !this.knownParticipants.has(p.id));
        newParticipants.forEach(participant => {
          logger.info('Participant joined', { id: participant.id, name: participant.name });
          this.emit('participant-joined', {
            id: participant.id,
            name: participant.name,
            timestamp: new Date(),
          });
          this.knownParticipants.add(participant.id);
        });

        // Find left participants (this is harder to detect reliably)
        // We would need to compare against a previous snapshot
      }

      this.lastParticipantCount = currentCount;

    } catch (error: any) {
      logger.debug('Error checking participant changes', { error: error.message });
    }
  }

  /**
   * Monitor for popup dialogs and permission requests
   */
  private async checkForPopups(): Promise<void> {
    try {
      const popups = await this.page.evaluate(() => {
        const dialogs = document.querySelectorAll('[role="dialog"], [aria-modal="true"]');
        return Array.from(dialogs).map(dialog => ({
          text: dialog.textContent?.slice(0, 200) || '',
          buttons: Array.from(dialog.querySelectorAll('button')).map(btn =>
            btn.textContent?.trim() || ''
          ),
        }));
      });

      for (const popup of popups) {
        logger.debug('Popup detected', { text: popup.text, buttons: popup.buttons });

        // Handle common permission popups
        if (popup.text.toLowerCase().includes('allow') ||
            popup.text.toLowerCase().includes('permission')) {
          await this.handlePermissionPopup(popup.buttons);
        }

        // Handle "Join without asking" type popups
        if (popup.text.toLowerCase().includes('join') &&
            popup.buttons.some(btn => btn.toLowerCase().includes('allow'))) {
          await this.handleJoinPopup(popup.buttons);
        }
      }

    } catch (error: any) {
      logger.debug('Error checking for popups', { error: error.message });
    }
  }

  /**
   * Handle permission request popups
   */
  private async handlePermissionPopup(buttons: string[]): Promise<void> {
    try {
      const allowButton = buttons.find(btn =>
        btn.toLowerCase().includes('allow') ||
        btn.toLowerCase().includes('yes')
      );

      if (allowButton) {
        logger.info('Granting permission popup');
        await this.page.click(`button:has-text("${allowButton}")`);
      }
    } catch (error: any) {
      logger.warn('Failed to handle permission popup', { error: error.message });
    }
  }

  /**
   * Handle join confirmation popups
   */
  private async handleJoinPopup(buttons: string[]): Promise<void> {
    try {
      const joinButton = buttons.find(btn =>
        btn.toLowerCase().includes('join') ||
        btn.toLowerCase().includes('allow')
      );

      if (joinButton) {
        logger.info('Confirming join popup');
        await this.page.click(`button:has-text("${joinButton}")`);
      }
    } catch (error: any) {
      logger.warn('Failed to handle join popup', { error: error.message });
    }
  }

  /**
   * Check if monitoring is active
   */
  isMonitoring(): boolean {
    return this.isMonitoring;
  }

  /**
   * Get current monitoring stats
   */
  getStats(): {
    monitoring: boolean;
    participantCount: number;
    knownParticipants: number;
  } {
    return {
      monitoring: this.isMonitoring,
      participantCount: this.lastParticipantCount,
      knownParticipants: this.knownParticipants.size,
    };
  }
}

