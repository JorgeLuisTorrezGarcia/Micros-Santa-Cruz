import { Router } from 'express';
import type { Response } from 'express';
import { and, eq } from 'drizzle-orm';
import { getDb, isDatabaseConfigured } from '../db/index.ts';
import { emailSubscriptions } from '../db/schema.ts';
import { emailNoticeVersion, emailPreferenceSchema } from '../db/validation.ts';
import { requestQuota } from '../middleware/limits.ts';
import {
  optionalAuth,
  requireAuth,
  SESSION_COOKIE_NAME,
  signSessionToken,
  upsertGoogleUserInDb,
  verifyGoogleIdToken,
} from '../middleware/auth.ts';

export const authRouter = Router();
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

export function sessionCookieOptions() {
  const isProduction = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction && process.env.SESSION_CROSS_SITE === 'true' ? ('none' as const) : ('lax' as const),
    path: '/',
  };
}

async function handleGoogleSignIn(idToken: unknown, res: Response) {
  if (typeof idToken !== 'string' || !idToken.trim() || idToken.length > 8192) {
    return { status: 400, body: { error: 'Token de Google requerido.' } };
  }

  if (!isDatabaseConfigured()) {
    return {
      status: 503,
      body: {
        offlineFallback: true,
        error: 'El inicio de sesión no está disponible temporalmente.',
      },
    };
  }

  const hasClientId = Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() ||
      process.env.VITE_GOOGLE_CLIENT_ID?.trim()
  );
  if (!hasClientId) {
    return {
      status: 501,
      body: {
        error: 'El inicio de sesión no está disponible temporalmente.',
      },
    };
  }

  const profile = await verifyGoogleIdToken(idToken.trim()).catch(() => null);
  if (!profile) {
    return {
      status: 401,
      body: { error: 'No se pudo validar el token de Google.' },
    };
  }

  const user = await upsertGoogleUserInDb(profile);
  const token = signSessionToken(user, SESSION_TTL_SECONDS);
  res.cookie(SESSION_COOKIE_NAME, token, {
    ...sessionCookieOptions(),
    maxAge: SESSION_TTL_SECONDS * 1000,
  });

  return {
    status: 200,
    body: {
      user,
    },
  };
}

authRouter.post(['/session', '/google'], async (req, res) => {
  try {
    const result = await handleGoogleSignIn(req.body?.idToken, res);
    res.status(result.status).json(result.body);
  } catch {
    res.status(503).json({ error: 'No pudimos iniciar sesión. Inténtalo más tarde.' });
  }
});

authRouter.get('/me', optionalAuth, (req, res) => {
  res.json({ user: req.user ?? null });
});

authRouter.use('/email-updates', requestQuota(30), requireAuth, (_req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  next();
});

authRouter.get('/email-updates', async (req, res) => {
  const db = getDb();
  if (!db) return res.status(503).json({ error: 'Preferencias no disponibles.' });
  const { id, email } = req.user!;
  const [subscription] = await db
    .select({ userId: emailSubscriptions.userId })
    .from(emailSubscriptions)
    .where(and(
      eq(emailSubscriptions.userId, id),
      eq(emailSubscriptions.email, email),
      eq(emailSubscriptions.noticeVersion, emailNoticeVersion)
    ));
  res.json({ accountId: id, enabled: Boolean(subscription) });
});

authRouter.patch('/email-updates', async (req, res) => {
  const parsed = emailPreferenceSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Revisa la opción y el aviso de correos.' });
  const { id, email } = req.user!;
  // A different account may have signed in from another tab.
  if (parsed.data.accountId !== id) return res.status(409).json({ error: 'La sesión ha cambiado.' });
  const db = getDb();
  if (!db) return res.status(503).json({ error: 'Preferencias no disponibles.' });

  if (parsed.data.enabled) {
    const consent = { email, noticeVersion: parsed.data.noticeVersion };
    await db.insert(emailSubscriptions).values({ userId: id, ...consent })
      .onConflictDoUpdate({
        target: emailSubscriptions.userId,
        set: { ...consent, subscribedAt: new Date() },
      });
  } else {
    await db.delete(emailSubscriptions).where(eq(emailSubscriptions.userId, id));
  }
  res.json({ accountId: id, enabled: parsed.data.enabled });
});

authRouter.post('/logout', (_req, res) => {
  res.clearCookie(SESSION_COOKIE_NAME, sessionCookieOptions());
  res.json({ ok: true });
});
