import { z } from 'zod';
import type { RequestParamHandler } from 'express';

const idSchema = z.uuid();
export const validateId: RequestParamHandler = (_req, res, next, value) => {
  if (!idSchema.safeParse(value).success) {
    res.status(400).json({ error: 'Identificador inválido.' });
    return;
  }
  next();
};
