import { Router } from 'express';
import type { Response } from 'express';
import { isDatabaseConfigured } from '../db/index.ts';
import {
  optionalAuth,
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

authRouter.post('/logout', (_req, res) => {
  res.clearCookie(SESSION_COOKIE_NAME, sessionCookieOptions());
  res.json({ ok: true });
});
