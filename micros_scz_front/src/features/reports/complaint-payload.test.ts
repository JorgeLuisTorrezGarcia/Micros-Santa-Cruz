import test from 'node:test';
import assert from 'node:assert/strict';
import { buildComplaintPayload } from './complaint-payload.ts';
import { buildComplaintShareText } from './complaint-sharing.ts';

test('sharing positive feedback never adds an accusation or precise coordinates', () => {
  const input = {
    lineLabel: 'Línea 12', occurredAt: '2026-12-18T15:00:00.000Z',
    occurredTimezone: 'America/La_Paz', latitude: -17.774356, longitude: -63.165245,
    description: 'Me ayudaron al bajar.',
  };
  const positive = buildComplaintShareText({ ...input, category: 'buen_servicio' });
  assert.match(positive, /buena experiencia/);
  assert.doesNotMatch(positive, /denuncio|mal servicio|riesgo|-17\.774356|-63\.165245/i);
  const report = buildComplaintShareText({ ...input, category: 'otro' });
  assert.match(report, /Me ayudaron al bajar/);
  assert.doesNotMatch(report, /denuncio|en riesgo|buena experiencia/i);
});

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
