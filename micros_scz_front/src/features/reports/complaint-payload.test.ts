import test from 'node:test';
import assert from 'node:assert/strict';
import { buildComplaintPayload } from './complaint-payload.ts';

test('complaint data uses local date, matched line, accuracy and cent precision', () => {
  const draft: Parameters<typeof buildComplaintPayload>[0] = {
    occurredAtLocal: '2026-01-01T10:00', lineLabel: 'línea 1', lineOptions: [{ id: '1', label: 'Línea 1' }],
    internalNumber: '', category: 'cobro_excesivo', direction: 'no_sabe', location: [-63.18, -17.78],
    locationAccuracyMeters: 12.4, stopReference: '', fareAmount: '2.55', description: 'Reporte de prueba',
  };
  const result = buildComplaintPayload(draft);
  assert.ok('payload' in result);
  assert.equal(result.payload.lineId, '1');
  assert.equal(result.payload.latitude, -17.78);
  assert.equal(result.payload.locationAccuracyMeters, 12);
  assert.equal(result.payload.fareAmount, 2.55);
  assert.ok('error' in buildComplaintPayload({ ...draft, fareAmount: '2.555' }));
  assert.ok('error' in buildComplaintPayload({ ...draft, occurredAtLocal: '' }));
});
