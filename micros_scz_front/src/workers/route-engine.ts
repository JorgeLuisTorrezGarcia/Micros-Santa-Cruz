import GeoJSONVT from 'geojson-vt';
import vtpbf from 'vt-pbf';
import { parseRouteData } from '../domain/routing/route-data.ts';
import { calculateTrips } from '../domain/routing/routing.ts';
import { SpatialRouteIndex } from '../domain/routing/spatial-index.ts';
import { StreetIndex, parseStreetGeoJson } from '../domain/routing/street-index.ts';
import type { RouteHandlers } from './route-protocol.ts';

// The worker and its local fallback each own their indices and share all query logic.
export function createRouteEngine(streets = new StreetIndex()): RouteHandlers {
  let spatialIndex = new SpatialRouteIndex();
  let tiles: GeoJSONVT | null = null;

  return {
    INIT_DATA(payload) {
      const start = performance.now();
      const { routes, stats, geoJson } = parseRouteData(payload);
      const nextIndex = new SpatialRouteIndex();
      nextIndex.buildIndex(routes);
      const nextTiles = new GeoJSONVT(geoJson, {
        maxZoom: 16,
        indexMaxZoom: 14,
        tolerance: 3,
        extent: 4096,
        buffer: 64,
      });

      // Publish both indices together only once the entire dataset is ready.
      spatialIndex = nextIndex;
      tiles = nextTiles;
      const loadTimeMs = Math.round(performance.now() - start);
      return {
        routes: routes.map(({ coordinates, rawProperties, ...summary }) => summary),
        stats: { ...stats, loadTimeMs },
        geoJson,
      };
    },

    INIT_STREETS({ geoJsonObject }) {
      const segments = parseStreetGeoJson(geoJsonObject);
      streets.buildIndex(segments);
      return { count: segments.length };
    },

    QUERY_NEAR({ point, radiusMeters }) {
      return { results: spatialIndex.findRoutesNearPoint(point, radiusMeters) };
    },

    QUERY_PLAN(options) {
      return { trips: calculateTrips({ ...options, spatialIndex, streetIndex: streets }) };
    },

    GET_TILE({ z, x, y }) {
      const tile = tiles?.getTile(z, x, y);
      if (!tile) return { buffer: null };
      const bytes = vtpbf.fromGeojsonVt({ routes: tile });
      return { buffer: bytes.buffer as ArrayBuffer };
    },
  };
}
