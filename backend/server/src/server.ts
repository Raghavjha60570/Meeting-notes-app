import app from './app';
import env from './config/env';
import logger from './lib/logger';

// Import workers to initialize them
import './workers/deepgramReceiver.worker';
import './workers/analysis.worker';

// Import Google Meet bot queue service
import './services/googleBotQueue.service';

const PORT = parseInt(env.PORT, 10);

const server = app.listen(PORT, () => {
  logger.info(`🚀 Server running on port ${PORT}`, {
    env: env.NODE_ENV,
    port: PORT,
  });
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

