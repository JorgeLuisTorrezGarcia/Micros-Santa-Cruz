import type { RouteSummary } from '../transit.ts';

// The fragment selects a line on the existing map. It is never sent to the server.
export function lineFragment(label: string) {
  const key = label.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/^linea\s+/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return '#linea=' + key;
}

export function linkedRoutes(routes: RouteSummary[], hash: string) {
  if (!hash.startsWith('#linea=') || hash.length === 7) return [];
  return routes.filter(route => lineFragment(route.label) === hash);
}
