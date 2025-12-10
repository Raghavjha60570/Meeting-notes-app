import { chromium, Browser, BrowserContext, Page } from 'playwright';
import env from '../config/env';
import logger from '../lib/logger';

export class BotBrowser {
  private browser: Browser | null = null;

  /**
   * Launch browser with Google Meet compatible configuration
   */
  async launch(): Promise<{ browser: Browser; context: BrowserContext; page: Page }> {
    try {
      logger.info('Launching Playwright browser for Google Meet bot');

      // Launch browser with audio capture capabilities
      this.browser = await chromium.launch({
        headless: false, // Google Meet requires non-headless for proper audio handling
        args: [
          // Audio and video permissions
          '--use-fake-ui-for-media-stream',
          '--use-fake-device-for-media-stream',
          '--allow-file-access-from-files',
          '--autoplay-policy=no-user-gesture-required',

          // WebRTC and networking
          '--force-webrtc-ip-handling-policy=default_public_interface_only',
          '--disable-webrtc-encryption',
          '--enable-webrtc-stun-origin',
          '--disable-web-security',

          // Chrome stability
          '--no-sandbox',
          '--disable-dev-shm-usage',
          '--disable-gpu',
          '--disable-software-rasterizer',
          '--disable-background-timer-throttling',
          '--disable-renderer-backgrounding',
          '--disable-backgrounding-occluded-windows',

          // Audio device handling
          '--alsa-output-device=plug:default',
          '--audio-buffer-size=0',
          '--disable-audio-output',
          '--mute-audio',

          // Logging and debugging
          '--enable-logging',
          '--v=1',
          '--log-level=0',

          // Permissions
          '--disable-blink-features=AutomationControlled',
          '--disable-features=VizDisplayCompositor',
          '--disable-extensions',

          // Memory and performance
          '--max_old_space_size=4096',
          '--memory-pressure-off',
          '--disable-low-end-device-mode',

          // Window and display
          '--window-size=1920,1080',
          '--start-maximized',
          '--disable-default-apps',
          '--disable-sync',
          '--no-first-run',
        ],
      });

      // Create context with permissions
      const context = await this.browser.newContext({
        permissions: ['microphone', 'camera', 'notifications'],
        userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        viewport: { width: 1920, height: 1080 },
        locale: 'en-US',
        timezoneId: 'America/New_York',
        geolocation: { latitude: 40.7128, longitude: -74.0060 }, // NYC coordinates
      });

      // Set up context with cookies if available
      await this.setupContext(context);

      // Create page
      const page = await context.newPage();

      // Set up page for Google Meet
      await this.setupPage(page);

      logger.info('Browser launched successfully for Google Meet bot');

      return { browser: this.browser, context, page };

    } catch (error: any) {
      logger.error('Failed to launch browser', { error: error.message });
      if (this.browser) {
        await this.browser.close();
      }
      throw error;
    }
  }

  /**
   * Setup browser context with cookies and permissions
   */
  private async setupContext(context: BrowserContext): Promise<void> {
    try {
      // Load stored cookies if available
      if (env.GOOGLE_AUTH_TYPE === 'cookies') {
        await this.loadCookies(context);
      }

      // Set up local storage and session storage
      const page = await context.newPage();
      await page.goto('https://meet.google.com');

      // Clear any existing storage
      await page.evaluate(() => {
        localStorage.clear();
        sessionStorage.clear();
      });

      // Set Google Meet specific preferences
      await page.evaluate(() => {
        localStorage.setItem('gm-settings', JSON.stringify({
          camera: false,
          mic: false,
          speaker: true,
          layout: 'tiled',
          quality: 'high',
        }));
      });

      await page.close();

      logger.debug('Browser context setup completed');

    } catch (error: any) {
      logger.warn('Failed to setup browser context', { error: error.message });
    }
  }

  /**
   * Setup page for Google Meet interaction
   */
  private async setupPage(page: Page): Promise<void> {
    try {
      // Set up console logging
      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          logger.warn('Browser console error', { message: msg.text() });
        }
      });

      // Set up page errors
      page.on('pageerror', (error) => {
        logger.error('Browser page error', { error: error.message });
      });

      // Set up request/response monitoring
      page.on('response', (response) => {
        if (response.status() >= 400) {
          logger.warn('HTTP error response', {
            url: response.url(),
            status: response.status(),
          });
        }
      });

      // Inject scripts to help with automation
      await page.addInitScript(() => {
        // Override navigator.webdriver to avoid detection
        Object.defineProperty(navigator, 'webdriver', {
          get: () => undefined,
        });

        // Mock permissions API
        const originalQuery = window.navigator.permissions.query;
        window.navigator.permissions.query = (parameters) => (
          parameters.name === 'notifications' ||
          parameters.name === 'microphone' ||
          parameters.name === 'camera' ?
            Promise.resolve({ state: 'granted' } as PermissionStatus) :
            originalQuery(parameters)
        );
      });

      // Set default timeout
      page.setDefaultTimeout(30000);
      page.setDefaultNavigationTimeout(30000);

      logger.debug('Page setup completed');

    } catch (error: any) {
      logger.error('Failed to setup page', { error: error.message });
      throw error;
    }
  }

  /**
   * Load stored Google cookies
   */
  private async loadCookies(context: BrowserContext): Promise<void> {
    try {
      const cookiesPath = env.GOOGLE_BOT_COOKIES_BUCKET || './cookies.json';

      // Try to load from S3 first, then local file
      let cookiesData: any = null;

      if (cookiesPath.startsWith('s3://')) {
        // Load from S3
        const { getFile } = await import('../lib/s3');
        const cookiesContent = await getFile(env.AWS_S3_BUCKET || 'recordings', 'google-cookies.json');
        cookiesData = JSON.parse(cookiesContent.toString());
      } else {
        // Load from local file
        const fs = await import('fs/promises');
        const cookiesContent = await fs.readFile(cookiesPath, 'utf-8');
        cookiesData = JSON.parse(cookiesContent);
      }

      if (cookiesData && Array.isArray(cookiesData)) {
        await context.addCookies(cookiesData);
        logger.info('Google cookies loaded successfully');
      } else {
        logger.warn('Invalid or missing cookies data');
      }

    } catch (error: any) {
      logger.warn('Failed to load Google cookies, will use login flow', { error: error.message });
    }
  }

  /**
   * Save cookies for future use
   */
  async saveCookies(context: BrowserContext): Promise<void> {
    try {
      const cookies = await context.cookies();
      const cookiesPath = env.GOOGLE_BOT_COOKIES_BUCKET || './cookies.json';

      if (cookiesPath.startsWith('s3://')) {
        // Save to S3
        const { uploadFile } = await import('../lib/s3');
        await uploadFile({
          bucket: env.AWS_S3_BUCKET || 'recordings',
          key: 'google-cookies.json',
          body: JSON.stringify(cookies, null, 2),
          contentType: 'application/json',
        });
      } else {
        // Save to local file
        const fs = await import('fs/promises');
        await fs.writeFile(cookiesPath, JSON.stringify(cookies, null, 2));
      }

      logger.info('Google cookies saved successfully');

    } catch (error: any) {
      logger.error('Failed to save Google cookies', { error: error.message });
    }
  }

  /**
   * Close browser
   */
  async close(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
      logger.info('Browser closed');
    }
  }

  /**
   * Check if browser is running
   */
  isRunning(): boolean {
    return this.browser !== null;
  }
}

