import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveLocation } from './resolveLocation.ts';

const places = [
  { id: 1, name: 'Biblioteca Norte', category: 'Educación', lon: -63.19, lat: -17.74, dir: 'Calle Roble' },
  { id: 2, name: 'Biblioteca', category: 'Educación', lon: -63.17, lat: -17.78 },
];

test('copilot prefers an exact place name before partial names and addresses', () => {
  assert.deepEqual(resolveLocation(' BIBLIOTECA ', places), { coords: [-63.17, -17.78], label: 'Biblioteca' });
  assert.deepEqual(resolveLocation('calle roble', places), { coords: [-63.19, -17.74], label: 'Biblioteca Norte' });
});

test('copilot retains landmarks but never substitutes the city center for a missing destination', () => {
  assert.deepEqual(resolveLocation('La Gabriel', [])?.coords, resolveLocation('UAGRM', [])?.coords);
  assert.equal(resolveLocation('Destino desconocido', []), null);
  assert.equal(resolveLocation('    ', places), null);
  assert.equal(resolveLocation('', []), null);
});
