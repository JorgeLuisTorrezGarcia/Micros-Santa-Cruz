import type { RouteSummary } from '../transit.ts';

export function sortRoutesByLineNumber<T extends RouteSummary>(routes: readonly T[]): T[] {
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
