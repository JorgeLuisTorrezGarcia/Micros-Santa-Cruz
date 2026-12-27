import { Router } from 'express';
import { checkDatabaseHealth } from '../db/index.ts';
import { geminiEnabled } from './agent.ts';

export const healthRouter = Router();

let cachedCheck: ReturnType<typeof checkDatabaseHealth> | undefined;
let expiresAt = 0;

healthRouter.get('/health', async (_req, res, next) => {
  if (!cachedCheck || Date.now() >= expiresAt) {
    cachedCheck = checkDatabaseHealth();
    expiresAt = Date.now() + 5000;
  }
  const db = await cachedCheck.catch(error => { next(error); return null; });
  if (!db) return;
  const googleAuthConfigured = Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() ||
      process.env.VITE_GOOGLE_CLIENT_ID?.trim()
  );

  res.json({
    ok: true,
    service: 'micros-scz-api',
    timestamp: new Date().toISOString(),
    database: db,
    googleAuthConfigured,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    geminiEnabled: geminiEnabled(),
  });
});
