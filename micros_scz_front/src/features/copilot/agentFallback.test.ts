import type { POIItem } from '../../domain/places.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseAgentMessageLocally } from './agentFallback.ts';

const places: POIItem[] = [
  {
    id: 'uagmr',
    name: 'Universidad Autónoma Gabriel René Moreno',
    category: 'Universidades',
    lat: -17.7741,
    lon: -63.1977,
  },
  {
    id: 'uagmr-campus',
    name: 'U.A.G.R.M. Campus Central',
    category: 'Universidades',
    lat: -17.7741,
    lon: -63.1977,
  },
  {
    id: 'ventura',
    name: 'Ventura Mall',
    category: 'Centros Comerciales',
    lat: -17.759,
    lon: -63.2,
  },
  {
    id: 'ramada',
    name: 'Nuevo Mercado La Ramada',
    category: 'Mercados',
    lat: -17.79,
    lon: -63.19,
  },
  {
    id: 'plaza-24',
    name: 'Plaza 24 de Septiembre',
    category: 'Plazas y Parques',
    lat: -17.7833,
    lon: -63.1821,
  },
];

test('local parser resolves informal place names for route requests', () => {
  const result = parseAgentMessageLocally(
    '¿Qué micro me lleva de la Gabriel al Ventura Mall?',
    places
  );

  assert.deepEqual(result.functionCalls, [
    {
      name: 'planRoute',
      args: {
        originName: 'Universidad Autónoma Gabriel René Moreno',
        destName: 'Ventura Mall',
      },
    },
  ]);
});

test('local parser recognizes punctuated acronyms and place aliases', () => {
  const result = parseAgentMessageLocally(
    '¿Qué micros pasan cerca de UAGRM?',
    places
  );

  assert.equal(result.functionCalls[0]?.name, 'searchNearbyMicros');
  assert.equal(result.functionCalls[0]?.args.locationName, 'U.A.G.R.M. Campus Central');

  const punctuatedResult = parseAgentMessageLocally(
    '¿Qué micros pasan cerca de la U.A.G.R.M.?',
    places
  );
  assert.equal(punctuatedResult.functionCalls[0]?.name, 'searchNearbyMicros');
  assert.equal(
    punctuatedResult.functionCalls[0]?.args.locationName,
    'U.A.G.R.M. Campus Central'
  );
});

test('local parser extracts nearby place names and requested radius', () => {
  const result = parseAgentMessageLocally(
    '¿Qué micros pasan cerca de La Ramada a 300 metros?',
    places
  );

  assert.deepEqual(result.functionCalls, [
    {
      name: 'searchNearbyMicros',
      args: { locationName: 'Nuevo Mercado La Ramada', radiusMeters: 300 },
    },
  ]);
});

test('local parser resolves alarm targets from the place catalog', () => {
  const result = parseAgentMessageLocally(
    'Avísame a 200 metros de la Plaza 24 de Septiembre',
    places
  );

  assert.deepEqual(result.functionCalls, [
    {
      name: 'setGeofenceAlarm',
      args: { targetName: 'Plaza 24 de Septiembre', thresholdMeters: 200 },
    },
  ]);
});

test('local parser handles line and category requests', () => {
  const lineResult = parseAgentMessageLocally(
    'Mostrame por dónde va la línea 72',
    places
  );
  const categoryResult = parseAgentMessageLocally('Mostrame hospitales', places);

  assert.deepEqual(lineResult.functionCalls, [
    { name: 'highlightLine', args: { lineIdentifier: '72' } },
  ]);
  assert.deepEqual(categoryResult.functionCalls, [
    {
      name: 'explorePlaces',
      args: { category: 'Hospitales y Centros de Salud' },
    },
  ]);
});

test('local parser routes business searches to the business directory', () => {
  const result = parseAgentMessageLocally('¿Dónde venden zapatos?', places);

  assert.deepEqual(result.functionCalls, [
    {
      name: 'searchBusinesses',
      args: { query: '¿Dónde venden zapatos?' },
    },
  ]);
});

test('local parser asks for a real place instead of inventing a nearby location', () => {
  const result = parseAgentMessageLocally(
    '¿Qué micros pasan cerca de un lugar desconocido?',
    places
  );

  assert.deepEqual(result.functionCalls, []);
  assert.match(result.reply, /nombre de un lugar/i);
});
