import type { RouteItem } from '../types.ts';

export function sortRoutesByLineNumber(routes: RouteItem[]): RouteItem[] {
  return [...routes].sort(
    (first, second) =>
      first.label.localeCompare(second.label, 'es', {
        numeric: true,
        sensitivity: 'base',
      }) ||
      first.direction - second.direction ||
      first.id.localeCompare(second.id, 'es', { numeric: true, sensitivity: 'base' })
  );
}
