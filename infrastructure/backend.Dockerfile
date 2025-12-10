# Backend Dockerfile - Multistage Build
# Stage 1: Builder
FROM node:20-alpine AS builder

WORKDIR /app

# Install pnpm (optional, using npm ci for now)
# RUN npm install -g pnpm

# Copy package files
COPY backend/server/package*.json ./
COPY backend/prisma ./prisma

# Install dependencies
RUN npm ci --only=production=false

# Copy source code
COPY backend/server/tsconfig.json ./
COPY backend/server/src ./src

# Generate Prisma Client
RUN npx prisma generate --schema=../prisma/schema.prisma

# Build TypeScript
RUN npm run build

# Stage 2: Runner
FROM node:20-alpine AS runner

WORKDIR /app

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Copy package files
COPY backend/server/package*.json ./
COPY backend/prisma ./prisma

# Install production dependencies only
RUN npm ci --only=production && \
    npm cache clean --force

# Copy built files from builder
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma

# Generate Prisma Client in runner stage (for runtime)
RUN npx prisma generate --schema=../prisma/schema.prisma

# Create logs directory
RUN mkdir -p logs && chown -R nodejs:nodejs /app

# Switch to non-root user
USER nodejs

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=10s --timeout=3s --retries=5 \
  CMD node -e "require('http').get('http://localhost:3000/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Default command (can be overridden in docker-compose)
CMD ["node", "dist/server.js"]

