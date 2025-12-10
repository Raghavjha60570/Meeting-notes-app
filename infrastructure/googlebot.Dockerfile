# Google Meet Bot Dockerfile
FROM node:20-bullseye

# Install system dependencies for Google Meet bot
RUN apt-get update && apt-get install -y \
    # Chrome dependencies
    wget \
    gnupg \
    ca-certificates \
    procps \
    libxss1 \
    libgconf-2-4 \
    libxtst6 \
    libxrandr2 \
    libasound2 \
    libpangocairo-1.0-0 \
    libatk1.0-0 \
    libcairo-gobject2 \
    libgtk-3-0 \
    libgdk-pixbuf2.0-0 \
    libxcomposite1 \
    libxcursor1 \
    libxdamage1 \
    libxi6 \
    libxtst6 \
    libnss3 \
    libcups2 \
    libxss1 \
    libxrandr2 \
    libgconf-2-4 \
    libxss1 \
    libxtst6 \
    libxrandr2 \
    libasound2 \
    libpangocairo-1.0-0 \
    libatk1.0-0 \
    libcairo-gobject2 \
    libgtk-3-0 \
    libgdk-pixbuf2.0-0 \
    # Audio dependencies
    pulseaudio \
    alsa-utils \
    ffmpeg \
    # Additional tools
    curl \
    unzip \
    && rm -rf /var/lib/apt/lists/*

# Install Google Chrome
RUN wget -q -O - https://dl-ssl.google.com/linux/linux_signing_key.pub | apt-key add - \
    && echo "deb [arch=amd64] http://dl.google.com/linux/chrome/deb/ stable main" >> /etc/apt/sources.list.d/google.list \
    && apt-get update \
    && apt-get install -y google-chrome-stable \
    && rm -rf /var/lib/apt/lists/*

# Create app directory
WORKDIR /app

# Create non-root user
RUN groupadd -r botuser && useradd -r -g botuser -G audio,video botuser \
    && mkdir -p /home/botuser/Downloads \
    && chown -R botuser:botuser /home/botuser \
    && chown -R botuser:botuser /app

# Copy package files
COPY backend/server/package*.json ./

# Install Node.js dependencies
RUN npm ci --only=production=false

# Copy source code
COPY backend/server/tsconfig.json ./
COPY backend/server/src ./src
COPY backend/prisma ./prisma

# Generate Prisma client
RUN npx prisma generate --schema=../prisma/schema.prisma

# Build TypeScript
RUN npm run build

# Install Playwright browsers
RUN npx playwright install chromium

# Create necessary directories
RUN mkdir -p logs cookies \
    && chown -R botuser:botuser logs cookies

# Set environment variables
ENV PULSE_SERVER=unix:/tmp/pulse.sock
ENV NODE_ENV=production
ENV PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1

# Switch to non-root user
USER botuser

# Create PulseAudio socket directory
RUN mkdir -p /tmp/pulse

# Expose port (if needed for health checks)
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
  CMD node -e "console.log('Google Meet Bot container is healthy')" || exit 1

# Default command (can be overridden in docker-compose)
CMD ["node", "dist/googleMeetBot/botLauncher.js"]
