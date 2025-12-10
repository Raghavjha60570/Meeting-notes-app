import { BrowserContext, Page } from 'playwright';
import env from '../config/env';
import logger from '../lib/logger';
import { BotBrowser } from './browser';

export class GoogleLogin {
  private context: BrowserContext;
  private page: Page;
  private browserHelper: BotBrowser;

  constructor(context: BrowserContext, page: Page) {
    this.context = context;
    this.page = page;
    this.browserHelper = new BotBrowser();
  }

  /**
   * Ensure the browser is authenticated with Google
   */
  async ensureAuthenticated(): Promise<void> {
    try {
      // Check if already logged in by visiting Google Meet
      await this.page.goto('https://meet.google.com', { waitUntil: 'networkidle' });

      // Wait a bit for redirects
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Check if we're already logged in (look for main Meet interface)
      const isLoggedIn = await this.page.$('[data-email], [aria-label*="meeting"], [data-tooltip*="Create a meeting"]');

      if (isLoggedIn) {
        logger.info('Already authenticated with Google');
        return;
      }

      // Need to authenticate
      logger.info('Authentication required, using configured method');

      if (env.GOOGLE_AUTH_TYPE === 'credentials') {
        await this.loginWithCredentials();
      } else {
        // Default to credentials if cookies fail or not configured
        await this.loginWithCredentials();
      }

      // Save cookies for future use
      await this.browserHelper.saveCookies(this.context);

    } catch (error: any) {
      logger.error('Authentication failed', { error: error.message });
      throw error;
    }
  }

  /**
   * Login using email and password credentials
   */
  private async loginWithCredentials(): Promise<void> {
    try {
      logger.info('Starting Google credential-based login');

      if (!env.GOOGLE_EMAIL || !env.GOOGLE_PASSWORD) {
        throw new Error('GOOGLE_EMAIL and GOOGLE_PASSWORD environment variables are required for credential login');
      }

      // Navigate to Google login page
      await this.page.goto('https://accounts.google.com/signin/v2/identifier', {
        waitUntil: 'networkidle'
      });

      // Wait for email input
      await this.page.waitForSelector('input[type="email"]', { timeout: 10000 });

      // Enter email
      await this.page.fill('input[type="email"]', env.GOOGLE_EMAIL);
      await this.page.click('#identifierNext');

      // Wait for password input
      await this.page.waitForSelector('input[type="password"]', { timeout: 10000 });

      // Enter password
      await this.page.fill('input[type="password"]', env.GOOGLE_PASSWORD);
      await this.page.click('#passwordNext');

      // Wait for successful login or 2FA challenge
      await this.page.waitForFunction(
        () => {
          // Check if we're redirected away from login pages
          return !window.location.href.includes('accounts.google.com');
        },
        { timeout: 30000 }
      );

      // Check for 2FA challenge
      const has2FA = await this.page.$('[data-challengetype], [aria-label*="Verify it\'s you"]');

      if (has2FA) {
        logger.warn('2FA challenge detected - manual intervention required');
        throw new Error('2FA authentication required. Please complete authentication manually and save cookies.');
      }

      // Verify we're logged in
      await this.page.goto('https://meet.google.com', { waitUntil: 'networkidle' });
      await new Promise(resolve => setTimeout(resolve, 2000));

      const isLoggedIn = await this.page.$('[data-email], [aria-label*="meeting"]');
      if (!isLoggedIn) {
        throw new Error('Login verification failed');
      }

      logger.info('Successfully authenticated with Google using credentials');

    } catch (error: any) {
      logger.error('Credential-based login failed', { error: error.message });
      throw error;
    }
  }

  /**
   * Check if current session is still valid
   */
  async isAuthenticated(): Promise<boolean> {
    try {
      await this.page.goto('https://meet.google.com', { waitUntil: 'networkidle' });
      await new Promise(resolve => setTimeout(resolve, 2000));

      const isLoggedIn = await this.page.$('[data-email], [aria-label*="meeting"]');
      return !!isLoggedIn;
    } catch {
      return false;
    }
  }

  /**
   * Logout from Google (cleanup)
   */
  async logout(): Promise<void> {
    try {
      logger.info('Logging out from Google');

      await this.page.goto('https://accounts.google.com/Logout', { waitUntil: 'networkidle' });
      await new Promise(resolve => setTimeout(resolve, 1000));

    } catch (error: any) {
      logger.warn('Logout failed', { error: error.message });
    }
  }

  /**
   * Get current account info
   */
  async getAccountInfo(): Promise<{ email?: string; name?: string } | null> {
    try {
      await this.page.goto('https://myaccount.google.com', { waitUntil: 'networkidle' });

      const email = await this.page.$eval('[data-email]', el => el.getAttribute('data-email'));
      const name = await this.page.$eval('[data-name]', el => el.getAttribute('data-name'));

      return { email, name };
    } catch {
      return null;
    }
  }

  /**
   * Handle Google account selection (if multiple accounts)
   */
  private async handleAccountSelection(): Promise<void> {
    try {
      // Check for account selection page
      const accountList = await this.page.$$('[data-identifier]');

      if (accountList.length > 1) {
        logger.info('Multiple Google accounts detected, selecting first account');

        // Click on the first account
        await accountList[0].click();
      }
    } catch (error: any) {
      logger.debug('No account selection needed', { error: error.message });
    }
  }

  /**
   * Handle Google security checks
   */
  private async handleSecurityChecks(): Promise<void> {
    try {
      // Check for unusual activity warning
      const unusualActivity = await this.page.$('text=/unusual activity|security check/i');

      if (unusualActivity) {
        logger.warn('Google security check detected - may require manual intervention');
        // Wait for manual resolution
        await this.page.waitForNavigation({ timeout: 120000 });
      }

      // Check for device verification
      const deviceVerification = await this.page.$('text=/verify your device|new device/i');

      if (deviceVerification) {
        logger.warn('Device verification required - may require manual intervention');
        await this.page.waitForNavigation({ timeout: 120000 });
      }

    } catch (error: any) {
      logger.debug('No security checks detected', { error: error.message });
    }
  }

  /**
   * Setup persistent login session
   */
  async setupPersistentSession(): Promise<void> {
    try {
      // Set session to stay logged in
      await this.page.evaluate(() => {
        localStorage.setItem('google_login_persistence', 'true');
        sessionStorage.setItem('google_login_timestamp', Date.now().toString());
      });

      logger.debug('Persistent session configured');
    } catch (error: any) {
      logger.warn('Failed to configure persistent session', { error: error.message });
    }
  }
}

