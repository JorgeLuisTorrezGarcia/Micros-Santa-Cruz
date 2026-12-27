import type { RouteItem } from '../transit.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { sortRoutesByLineNumber } from './route-order.ts';

function route(id: string, label: string, direction: number): RouteItem {
  return {
    id,
    label,
    direction,
    directionLabel: direction === 1 ? 'Ida (S1)' : 'Vuelta (S2)',
    color: '#10b981',
    coordinates: [],
    totalDistanceMeters: 0,
    bbox: [0, 0, 0, 0],
  };
}

test('sorts route labels numerically and directions consistently without mutating input', () => {
  const routes = [
    route('line-10-return', 'Línea 10', 2),
    route('line-2-return', 'Línea 2', 2),
    route('line-2-outbound', 'Línea 2', 1),
    route('line-10-outbound', 'Línea 10', 1),
    route('line-1-outbound', 'Línea 1', 1),
  ];

  const sorted = sortRoutesByLineNumber(routes);

  assert.deepEqual(
    sorted.map(({ id }) => id),
    [
      'line-1-outbound',
      'line-2-outbound',
      'line-2-return',
      'line-10-outbound',
      'line-10-return',
    ]
  );
  assert.equal(routes[0].id, 'line-10-return');
});
