import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import logger from './lib/logger';

// Routes
import zoomRoutes from './routes/zoom.routes';
import deepgramRoutes from './routes/deepgram.routes';
import meetingsRoutes from './routes/meetings.routes';
import analysisRoutes from './routes/analysis.routes';

const app: Express = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use((req: Request, res: Response, next: NextFunction) => {
  logger.info(`${req.method} ${req.path}`, {
    ip: req.ip,
    userAgent: req.get('user-agent'),
  });
  next();
});

// Health check
app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/zoom', zoomRoutes);
app.use('/api/deepgram', deepgramRoutes);
app.use('/api/meetings', meetingsRoutes);
app.use('/api/analysis', analysisRoutes);

// 404 handler
app.use((req: Request, res: Response) => {
  res.status(404).json({ error: 'Route not found' });
});

// Error handler
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  logger.error('Unhandled error', {
    error: err.message,
    stack: err.stack,
    path: req.path,
  });

  res.status(500).json({
    error: 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { message: err.message }),
  });
});

export default app;

