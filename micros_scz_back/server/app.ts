import helmet from 'helmet';
import express from 'express';
import { databaseConnectionOptions } from './db/index.ts';
import type { Express, NextFunction, Request, Response } from 'express';
import { getSessionSecret, enforceCookieOrigin } from './middleware/auth.ts';
import { requestQuota } from './middleware/limits.ts';
import { createCorsMiddleware, OriginDeniedError } from './middleware/cors.ts';
import { healthRouter } from './routes/health.ts';
import { authRouter } from './routes/auth.ts';
import { communityRouter } from './routes/community.ts';
import { businessesRouter } from './routes/businesses.ts';
import { favoritesRouter } from './routes/favorites.ts';
import { feedbackRouter } from './routes/feedback.ts';
import { complaintRouter } from './routes/complaints.ts';
import { adminRouter } from './routes/admin.ts';
import { agentRouter } from './routes/agent.ts';

export function createApiApp(): Express {
  getSessionSecret();
  if (process.env.DATABASE_URL?.trim()) databaseConnectionOptions(process.env.DATABASE_URL.trim());
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  const trustedProxyHops = process.env.TRUST_PROXY_HOPS?.trim();
  if (trustedProxyHops) {
    const hopCount = Number(trustedProxyHops);
    if (
      !/^\d+$/.test(trustedProxyHops) ||
      !Number.isSafeInteger(hopCount) ||
      hopCount < 1
    ) {
      throw new Error('TRUST_PROXY_HOPS debe ser un entero positivo.');
    }
    app.set('trust proxy', hopCount);
  }
  app.use(createCorsMiddleware(), enforceCookieOrigin);
  app.post('/api/agent/chat', requestQuota(12));
  const googleQuota = requestQuota(10, 15);
  app.use((req, res, next) => {
    const login = req.method === 'POST' && /^\/api\/auth\/(google|session)\/?$/i.test(req.path);
    const googleBearer = req.headers.authorization?.startsWith('Bearer ') &&
      req.headers.authorization.split('.').length === 3;
    if (login || googleBearer) return googleQuota(req, res, next);
    next();
  });
  app.get('/api/businesses/search', requestQuota(30));
  app.get('/api/community/bootstrap', requestQuota(45));
  app.get(['/api/businesses/mine', '/api/favorites', '/api/feedback/mine', '/api/auth/me'], requestQuota(60));
  app.get('/api/health', requestQuota(60));
  app.use('/api/admin', requestQuota(40));
  app.post('/api/feedback', requestQuota(10, 15));
  const writeQuota = requestQuota(40, 5);
  app.use(['/api/categories', '/api/places', '/api/favorites', '/api/businesses', '/api/admin'], (req, res, next) => {
    if (['POST', 'PATCH', 'DELETE'].includes(req.method)) return writeQuota(req, res, next);
    next();
  });
  app.use(express.json({ limit: '1mb' }));

  app.use('/api', healthRouter);
  app.use('/api/auth', authRouter);
  app.use('/api', communityRouter);
  app.use('/api', businessesRouter);
  app.use('/api/favorites', favoritesRouter);
  app.use('/api/feedback', feedbackRouter);
  app.use('/api/complaints', complaintRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/agent', agentRouter);

  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) return next(err);
    if (err instanceof OriginDeniedError) {
      res.status(403).json({ error: 'Origen no autorizado.' });
      return;
    }
    const status = err instanceof Error && 'status' in err ? err.status : undefined;
    if (status === 400 || status === 413 || status === 415) {
      res.status(status).json({ error: status === 413 ? 'Solicitud demasiado grande.' : 'Solicitud inválida.' });
      return;
    }
    res.status(500).json({ error: 'Error interno del servidor.' });
  });

  return app;
}
