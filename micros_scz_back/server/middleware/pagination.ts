import type { RequestHandler } from 'express';

export const PAGE_SIZE = 100;

export const paginate: RequestHandler = (req, res, next) => {
  const value = req.query.page ?? '0';
  if (typeof value !== 'string' || !/^(0|[1-9]\d{0,4})$/.test(value)) {
    res.status(400).json({ error: 'Página inválida.' });
    return;
  }
  res.locals.offset = Number(value) * PAGE_SIZE;
  next();
};

// A full page may require one final empty request. No extra rows are serialized.
export function hasMore(...lists: readonly unknown[][]) {
  return lists.some(list => list.length === PAGE_SIZE);
}
