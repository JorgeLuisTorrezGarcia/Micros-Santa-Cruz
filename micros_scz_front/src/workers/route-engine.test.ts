import assert from 'node:assert/strict';
import test from 'node:test';
import { createRouteEngine } from './route-engine.ts';
import type { Coordinates } from '../domain/geo.ts';

const origin: Coordinates = [-63.18, -17.78];
const destination: Coordinates = [-63.16, -17.78];
const data: GeoJSON.FeatureCollection = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: { nombre: 'Línea 12', sentido: 2 },
      geometry: {
        type: 'MultiLineString',
        coordinates: [[origin, destination], [[-63.15, -17.78], [-63.14, -17.78]]],
      },
    },
    { type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: origin } },
  ],
};

test('a dataset keeps route summaries, GeoJSON segments and the spatial index in sync', () => {
  const engine = createRouteEngine();
  const { routes, geoJson, stats } = engine.INIT_DATA({ geoJsonText: JSON.stringify(data) });
  assert.equal(stats.featureCount, 2);
  assert.equal(stats.routeCount, 2);
  assert.equal(stats.segmentCount, 2);
  assert.equal(routes[0].direction, 2);
  assert.equal('coordinates' in routes[0], false);
  assert.notEqual(routes[0].id, routes[1].id);
  assert.deepEqual(geoJson.features.map(f => f.properties?.id), routes.map(r => r.id));
  assert.deepEqual(geoJson.features[0].geometry, { type: 'LineString', coordinates: [origin, destination] });
  const { results } = engine.QUERY_NEAR({ point: origin, radiusMeters: 100 });
  assert.deepEqual(results.map(r => r.routeId), [routes[0].id]);
  const { trips } = engine.QUERY_PLAN({
    pointA: origin, pointB: destination, searchRadiusMeters: 350, maxTransferMeters: 180, enforceDirection: true,
  });
  assert.ok(trips.some(trip => trip.legs.some(leg => leg.routeId === routes[0].id)));
});

test('worker and fallback have independent indices and replace old data only on success', () => {
  const first = createRouteEngine();
  const second = createRouteEngine();
  const near = { point: origin, radiusMeters: 100 };
  first.INIT_DATA({ geoJsonObject: data });
  assert.throws(() => first.INIT_DATA({ geoJsonText: 'invalid' }));
  assert.equal(first.QUERY_NEAR(near).results.length, 1);
  assert.deepEqual(second.QUERY_NEAR(near).results, []);
  first.INIT_DATA({ geoJsonObject: { type: 'FeatureCollection', features: [] } });
  assert.deepEqual(first.QUERY_NEAR(near).results, []);
});

test('a map tile returns transferable bytes after the routes are indexed', () => {
  const engine = createRouteEngine();
  const z = 14;
  const tile = {
    z,
    x: Math.floor(((origin[0] + 180) / 360) * 2 ** z),
    y: Math.floor(((1 - Math.asinh(Math.tan(origin[1] * Math.PI / 180)) / Math.PI) / 2) * 2 ** z),
  };
  assert.equal(engine.GET_TILE(tile).buffer, null);
  engine.INIT_DATA({ geoJsonObject: data });
  const { buffer } = engine.GET_TILE(tile);
  assert.ok(buffer instanceof ArrayBuffer && buffer.byteLength > 0);
});
