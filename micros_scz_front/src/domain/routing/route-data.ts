import type { Coordinates } from '../geo.ts';
import { getRouteColor, haversineDistance, normalizeRouteName } from '../geo.ts';
import type { DatasetStats, RouteFeatureProperties, RouteGeoJson, RouteItem } from '../transit.ts';

export interface InitDataPayload {
  geoJsonText?: string;
  geoJsonObject?: GeoJSON.FeatureCollection;
  fileName?: string;
  fileSizeBytes?: number;
}

export function parseRouteData(payload: InitDataPayload) {
  let gj: GeoJSON.FeatureCollection;
  if (payload.geoJsonObject) {
    gj = payload.geoJsonObject;
  } else if (payload.geoJsonText) {
    gj = JSON.parse(payload.geoJsonText);
  } else {
    throw new Error('No GeoJSON content provided');
  }

  const features = gj.features || [];
  const routes: RouteItem[] = [];
  let totalSegments = 0;
  let totalDistanceMeters = 0;

  // Group or process features
  for (let idx = 0; idx < features.length; idx++) {
    const f = features[idx];
    if (!f || !f.geometry) continue;

    const props: RouteFeatureProperties = f.properties || {};
    const geom = f.geometry;
    const label = normalizeRouteName(props.nombre || props.name || props.linea || `Línea ${idx + 1}`);
    const direction = props.sentido === 2 ? 2 : 1;
    const color = props.color || getRouteColor(label, direction);
    const dirLabel = direction === 2 ? 'Vuelta (S2)' : 'Ida (S1)';

    let coordLists: Coordinates[][] = [];
    if (geom.type === 'MultiLineString') {
      coordLists = geom.coordinates as Coordinates[][];
    } else if (geom.type === 'LineString') {
      coordLists = [geom.coordinates as Coordinates[]];
    }

    for (let partIdx = 0; partIdx < coordLists.length; partIdx++) {
      const coords = coordLists[partIdx];
      if (!coords || coords.length < 2) continue;

      let routeDist = 0;
      let minX = coords[0][0];
      let maxX = coords[0][0];
      let minY = coords[0][1];
      let maxY = coords[0][1];

      for (let i = 0; i < coords.length - 1; i++) {
        const p1 = coords[i];
        const p2 = coords[i + 1];
        routeDist += haversineDistance(p1[0], p1[1], p2[0], p2[1]);
        minX = Math.min(minX, p2[0]);
        maxX = Math.max(maxX, p2[0]);
        minY = Math.min(minY, p2[1]);
        maxY = Math.max(maxY, p2[1]);
        totalSegments++;
      }

      totalDistanceMeters += routeDist;
      const routeId = `${label}_S${direction}_${partIdx}`;

      routes.push({
        id: routeId,
        label,
        direction,
        directionLabel: dirLabel,
        color,
        coordinates: coords,
        totalDistanceMeters: routeDist,
        bbox: [minX, minY, maxX, maxY],
        rawProperties: props,
      });
    }
  }

  // Build GeoJSON with normalized properties for geojson-vt
  const cleanGeoJSON: RouteGeoJson = {
    type: 'FeatureCollection',
    features: routes.map((r) => ({
      type: 'Feature',
      geometry: {
        type: 'LineString',
        coordinates: r.coordinates,
      },
      properties: {
        id: r.id,
        label: r.label,
        direction: r.direction,
        directionLabel: r.directionLabel,
        color: r.color,
        distanceMeters: Math.round(r.totalDistanceMeters),
      },
    })),
  };

  const fileSizeBytes =
    payload.fileSizeBytes || (payload.geoJsonText ? payload.geoJsonText.length : 0);
  const stats: Omit<DatasetStats, 'loadTimeMs'> = {
    featureCount: features.length,
    routeCount: routes.length,
    segmentCount: totalSegments,
    totalDistanceKm: Math.round(totalDistanceMeters / 1000),
    fileSizeBytes,
    fileName: payload.fileName || 'rutas_micro_scz.geojson',
  };

  return { routes, stats, geoJson: cleanGeoJSON };
}
