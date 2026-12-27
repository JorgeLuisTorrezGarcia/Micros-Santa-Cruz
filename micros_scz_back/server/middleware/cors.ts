import cors from 'cors';

export class OriginDeniedError extends Error {}

export function parseAllowedOrigins(raw?: string, appUrl?: string): string[] {
  const entries = new Set<string>();
  const production = process.env.NODE_ENV === 'production';
  for (const item of [...(raw ?? '').split(','), appUrl ?? '']) {
    const value = item.trim();
    if (!value || value === 'MY_APP_URL') continue;
    if (!URL.canParse(value)) throw new Error('Origen no válido en ALLOWED_ORIGINS o APP_URL.');
    const origin = new URL(value);
    if (!['https:', 'http:'].includes(origin.protocol) || origin.username || origin.password ||
        origin.pathname !== '/' || origin.search || origin.hash || origin.hostname.includes('*') ||
        (production && (origin.protocol !== 'https:' || ['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname)))) {
      throw new Error('Origen no válido en ALLOWED_ORIGINS o APP_URL.');
    }
    entries.add(origin.origin);
  }
  if (production && !entries.size) throw new Error('Define los orígenes HTTPS de producción.');
  return [...entries];
}

export function isOriginAllowed(origin: string | undefined, allowedOrigins: string[]): boolean {
  if (origin === undefined) return true;
  return allowedOrigins.includes(origin) || (
    process.env.NODE_ENV !== 'production' && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)
  );
}

export function createCorsMiddleware() {
  const allowedOrigins = parseAllowedOrigins(process.env.ALLOWED_ORIGINS, process.env.APP_URL);
  return cors({
    origin(origin, callback) {
      if (isOriginAllowed(origin, allowedOrigins)) callback(null, true);
      else callback(new OriginDeniedError('Origen CORS no autorizado.'));
    },
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
    maxAge: 86400,
  });
}
