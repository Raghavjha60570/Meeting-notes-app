import { Request, Response } from 'express';
import { googleMeetBot, BotSession } from '../googleMeetBot/botLauncher';
import { googleBotQueue } from '../services/googleBotQueue.service';
import { BotUtils } from '../googleMeetBot/utils';
import logger from '../lib/logger';

export class GoogleController {
  /**
   * Start a Google Meet bot session
   */
  async joinMeeting(req: Request, res: Response): Promise<void> {
    try {
      const { meetingUrl, meetingId } = req.body;

      // Validate input
      if (!meetingUrl) {
        res.status(400).json({
          error: 'meetingUrl is required',
        });
        return;
      }

      if (!BotUtils.isValidMeetUrl(meetingUrl)) {
        res.status(400).json({
          error: 'Invalid Google Meet URL format',
        });
        return;
      }

      // Use provided meeting ID or extract from URL
      const finalMeetingId = meetingId || BotUtils.extractMeetingId(meetingUrl);

      if (!finalMeetingId) {
        res.status(400).json({
          error: 'Could not extract meeting ID from URL',
        });
        return;
      }

      logger.info('Starting Google Meet bot session', {
        meetingUrl: BotUtils.sanitizeUrl(meetingUrl),
        meetingId: finalMeetingId,
      });

      // Start the bot session
      const session = await googleMeetBot.launchBot(meetingUrl, finalMeetingId);

      // Set up event handlers for queue processing
      googleMeetBot.on('transcript', async (data) => {
        try {
          await googleBotQueue.add('process-transcript', {
            botId: data.botId,
            meetingId: data.meetingId,
            transcript: data.transcript,
            confidence: data.confidence,
            timestamp: data.timestamp,
            isFinal: data.isFinal,
          });
        } catch (error: any) {
          logger.error('Failed to queue transcript', { error: error.message, data });
        }
      });

      googleMeetBot.on('meeting-ended', async (data) => {
        logger.info('Meeting ended, queuing final processing', data);
        await googleBotQueue.add('meeting-ended', data);
      });

      googleMeetBot.on('participant-event', async (data) => {
        await googleBotQueue.add('participant-event', data);
      });

      res.json({
        status: 'started',
        botId: session.id,
        meetingId: finalMeetingId,
        startTime: session.startTime,
      });

    } catch (error: any) {
      logger.error('Failed to start Google Meet bot', { error: error.message });
      res.status(500).json({
        error: 'Failed to start bot session',
        message: error.message,
      });
    }
  }

  /**
   * Stop a Google Meet bot session
   */
  async stopBot(req: Request, res: Response): Promise<void> {
    try {
      const { botId } = req.body;

      if (!botId) {
        res.status(400).json({
          error: 'botId is required',
        });
        return;
      }

      logger.info('Stopping Google Meet bot', { botId });

      await googleMeetBot.stopBot(botId);

      res.json({
        status: 'stopped',
        botId,
      });

    } catch (error: any) {
      logger.error('Failed to stop Google Meet bot', {
        error: error.message,
        botId: req.body.botId
      });
      res.status(500).json({
        error: 'Failed to stop bot session',
        message: error.message,
      });
    }
  }

  /**
   * Get status of a bot session
   */
  async getBotStatus(req: Request, res: Response): Promise<void> {
    try {
      const { botId } = req.params;

      if (!botId) {
        res.status(400).json({
          error: 'botId parameter is required',
        });
        return;
      }

      const session = googleMeetBot.getBotStatus(botId);

      if (!session) {
        res.status(404).json({
          error: 'Bot session not found',
        });
        return;
      }

      // Add additional status info
      const status = {
        ...session,
        duration: session.startTime ? BotUtils.formatDuration(Date.now() - session.startTime.getTime()) : null,
        audioCaptureActive: session.audioCapture?.isRunning() || false,
        deepgramConnected: session.deepgramStream?.isConnected() || false,
        eventMonitoringActive: session.eventDetector?.isMonitoring() || false,
      };

      res.json(status);

    } catch (error: any) {
      logger.error('Failed to get bot status', {
        error: error.message,
        botId: req.params.botId
      });
      res.status(500).json({
        error: 'Failed to get bot status',
        message: error.message,
      });
    }
  }

  /**
   * Get all active bot sessions
   */
  async getActiveBots(req: Request, res: Response): Promise<void> {
    try {
      const bots = googleMeetBot.getActiveBots();

      // Add computed fields
      const botsWithStats = bots.map(bot => ({
        ...bot,
        duration: bot.startTime ? BotUtils.formatDuration(Date.now() - bot.startTime.getTime()) : null,
        audioCaptureActive: bot.audioCapture?.isRunning() || false,
        deepgramConnected: bot.deepgramStream?.isConnected() || false,
        eventMonitoringActive: bot.eventDetector?.isMonitoring() || false,
      }));

      res.json({
        bots: botsWithStats,
        total: botsWithStats.length,
      });

    } catch (error: any) {
      logger.error('Failed to get active bots', { error: error.message });
      res.status(500).json({
        error: 'Failed to get active bots',
        message: error.message,
      });
    }
  }

  /**
   * Get system information for debugging
   */
  async getSystemInfo(req: Request, res: Response): Promise<void> {
    try {
      const systemInfo = await BotUtils.getSystemInfo();
      const botConfig = BotUtils.validateBotConfig();

      res.json({
        system: systemInfo,
        botConfig,
        environment: {
          nodeEnv: process.env.NODE_ENV,
          googleAuthType: process.env.GOOGLE_AUTH_TYPE,
          hasGoogleCredentials: !!(process.env.GOOGLE_EMAIL && process.env.GOOGLE_PASSWORD),
          hasDeepgramKey: !!process.env.DEEPGRAM_API_KEY,
          audioDevice: process.env.BOT_AUDIO_DEVICE,
        },
      });

    } catch (error: any) {
      logger.error('Failed to get system info', { error: error.message });
      res.status(500).json({
        error: 'Failed to get system info',
        message: error.message,
      });
    }
  }
}

// Export singleton instance
export const googleController = new GoogleController();
