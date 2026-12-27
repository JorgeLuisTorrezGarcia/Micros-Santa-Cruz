import rateLimit from 'express-rate-limit';

export function requestQuota(limit: number, minutes = 1) {
  return rateLimit({
    windowMs: minutes * 60_000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Demasiadas solicitudes. Inténtalo de nuevo en unos minutos.' },
  });
}
