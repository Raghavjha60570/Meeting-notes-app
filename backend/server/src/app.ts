import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { randomUUID } from 'crypto';
import logger from './lib/logger';

// Routes
import zoomRoutes from './routes/zoom.routes';
import deepgramRoutes from './routes/deepgram.routes';
import meetingsRoutes from './routes/meetings.routes';
import analysisRoutes from './routes/analysis.routes';
import googleRoutes from './routes/google.routes';

const app: Express = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request ID middleware
app.use((req: Request, res: Response, next: NextFunction) => {
  const requestId = (req.headers['x-request-id'] as string) || randomUUID();
  req.headers['x-request-id'] = requestId;
  res.setHeader('X-Request-ID', requestId);
  (req as any).requestId = requestId;
  next();
});

// Request logging with request ID
app.use((req: Request, res: Response, next: NextFunction) => {
  const requestId = (req as any).requestId;
  const requestLogger = logger.child({ requestId });
  (req as any).logger = requestLogger;
  
  requestLogger.info(`${req.method} ${req.path}`, {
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
app.use('/api/google', googleRoutes);

// 404 handler
app.use((req: Request, res: Response) => {
  res.status(404).json({ error: 'Route not found' });
});

// Error handler
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  const requestLogger = (req as any).logger || logger;
  requestLogger.error('Unhandled error', {
    error: err.message,
    stack: err.stack,
    path: req.path,
    requestId: (req as any).requestId,
  });

  res.status(500).json({
    error: 'Internal server error',
    requestId: (req as any).requestId,
    ...(process.env.NODE_ENV === 'development' && { message: err.message }),
  });
});

export default app;

