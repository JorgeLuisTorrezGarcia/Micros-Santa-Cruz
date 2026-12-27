import type { Coordinates } from '../../domain/geo.ts';
import type { TripOption } from '../../domain/transit.ts';
import React from 'react';
import * as maplibregl from 'maplibre-gl';
import { ThreeBusLayer } from './three-bus-layer.ts';
import type { AnimationSample } from './animation-trajectory.ts';

export function synchronizeMapToSample(
  map: maplibregl.Map,
  layer: ThreeBusLayer,
  sample: AnimationSample
) {
  layer.updateState({
    coords: sample.coords,
    bearingDeg: sample.bearing,
    isBus: sample.isBus,
    lineLabel: sample.lineLabel,
    lineColor: sample.lineColor,
    elapsedSeconds: sample.elapsedSeconds,
  });
  const trackerSource = map.getSource(
    'animation-vehicle-tracker-source'
  ) as maplibregl.GeoJSONSource | undefined;
  trackerSource?.setData({
    type: 'Feature',
    geometry: { type: 'Point', coordinates: sample.coords },
    properties: { color: sample.lineColor },
  });
  map.jumpTo({
    center: sample.coords,
    bearing: sample.cameraBearing,
    pitch: sample.cameraPitch,
    zoom: sample.cameraZoom,
  });
}

export function initializeNavigationMap(
  map: maplibregl.Map,
  trip: TripOption,
  sample: AnimationSample,
  startCoords: Coordinates,
  mapStyleUrl: string,
  threeLayerRef: React.MutableRefObject<ThreeBusLayer | null>,
  onReady: () => void
) {
  // --- 1. Add GeoJSON source for calculated trip route ---
  const routeFeatures: GeoJSON.Feature[] = [];

  // Walking segments
  trip.walkSegments.forEach((w, idx) => {
    const coords =
      w.pathCoordinates && w.pathCoordinates.length >= 2
        ? w.pathCoordinates
        : [w.from, w.to];
    routeFeatures.push({
      type: 'Feature',
      geometry: { type: 'LineString', coordinates: coords },
      properties: { isWalk: true, id: `walk-${idx}`, color: '#0f172a' },
    });
  });

  // Transit legs
  trip.legs.forEach((leg, idx) => {
    const coords =
      leg.pathCoordinates && leg.pathCoordinates.length >= 2
        ? leg.pathCoordinates
        : [leg.boardPoint, leg.alightPoint];
    routeFeatures.push({
      type: 'Feature',
      geometry: { type: 'LineString', coordinates: coords },
      properties: { isWalk: false, id: `leg-${idx}`, color: leg.color },
    });
  });

  map.addSource('animation-route-source', {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: routeFeatures },
  });

  // --- 1.1 3D Volumetric Extruded Buildings Layer ---
  // Enhances spatial depth and realism as the camera follows the micro through streets
  if (map.getSource('openmaptiles') && !map.getLayer('anim-3d-buildings')) {
    map.addLayer(
      {
        id: 'anim-3d-buildings',
        source: 'openmaptiles',
        'source-layer': 'building',
        type: 'fill-extrusion',
        minzoom: 14,
        paint: {
          'fill-extrusion-color': mapStyleUrl.includes('dark')
            ? [
                'interpolate',
                ['linear'],
                ['coalesce', ['get', 'render_height'], 9],
                0,
                '#1e293b',
                25,
                '#334155',
                60,
                '#475569',
              ]
            : [
                'interpolate',
                ['linear'],
                ['coalesce', ['get', 'render_height'], 9],
                0,
                '#e2e8f0',
                25,
                '#cbd5e1',
                60,
                '#94a3b8',
              ],
          'fill-extrusion-height': [
            'interpolate',
            ['linear'],
            ['zoom'],
            14,
            0,
            15,
            ['coalesce', ['get', 'render_height'], 7],
          ],
          'fill-extrusion-base': [
            'coalesce',
            ['get', 'render_min_height'],
            0,
          ],
          'fill-extrusion-opacity': 0.85,
        },
      }
    );
  }

  map.addLayer({
    id: 'anim-bus-glow',
    type: 'line',
    source: 'animation-route-source',
    filter: ['==', ['get', 'isWalk'], false],
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: {
      'line-color': ['get', 'color'],
      'line-width': 14,
      'line-blur': 7,
      'line-opacity': 0.3,
    },
  });

  // Route casing / road highlight
  map.addLayer({
    id: 'anim-bus-casing',
    type: 'line',
    source: 'animation-route-source',
    filter: ['==', ['get', 'isWalk'], false],
    paint: {
      'line-color': '#ffffff',
      'line-width': 12,
      'line-opacity': 0.95,
    },
  });

  // Bus route colored line
  map.addLayer({
    id: 'anim-bus-line',
    type: 'line',
    source: 'animation-route-source',
    filter: ['==', ['get', 'isWalk'], false],
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: {
      'line-color': ['get', 'color'],
      'line-width': 7.5,
      'line-opacity': 1,
    },
  });

  // Walking route dashed line
  map.addLayer({
    id: 'anim-walk-line',
    type: 'line',
    source: 'animation-route-source',
    filter: ['==', ['get', 'isWalk'], true],
    paint: {
      'line-color': '#0f172a',
      'line-width': 5,
      'line-dasharray': [1.8, 1.8],
    },
  });

  // --- 2. Add Native WebGL Point A and Point B GeoJSON Layers ---
  // Rendering directly inside the MapLibre WebGL canvas guarantees they are
  // 100% visible in the studio AND 100% captured in the downloaded MP4/WebM video!
  const originCoords: Coordinates =
    trip.walkSegments.length > 0 && trip.walkSegments[0].from
      ? trip.walkSegments[0].from
      : trip.legs.length > 0
      ? trip.legs[0].boardPoint
      : sample.coords;

  const destCoords: Coordinates =
    trip.walkSegments.length > 0 && trip.walkSegments[trip.walkSegments.length - 1].to
      ? trip.walkSegments[trip.walkSegments.length - 1].to
      : trip.legs.length > 0
      ? trip.legs[trip.legs.length - 1].alightPoint
      : sample.coords;

  const markerFeatures: GeoJSON.Feature[] = [
    {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: originCoords },
      properties: {
        role: 'origin',
        letter: 'A',
        title: 'A',
        color: '#10b981',
        ringColor: '#34d399',
      },
    },
    {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: destCoords },
      properties: {
        role: 'dest',
        letter: 'B',
        title: 'B',
        color: '#ef4444',
        ringColor: '#f87171',
      },
    },
  ];

  // Transfer waypoint (if transit transfer exists)
  if (trip.legs.length > 1 && trip.walkSegments.length > 1) {
    const transCoords = trip.walkSegments[1].from || trip.legs[0].alightPoint;
    markerFeatures.push({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: transCoords },
      properties: {
        role: 'transfer',
        letter: '⇄',
        title: 'TRANSBORDO',
        color: '#f59e0b',
        ringColor: '#fbbf24',
      },
    });
  }

  map.addSource('animation-poi-markers-source', {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: markerFeatures },
  });

  // Outer glowing ripple on pavement
  map.addLayer({
    id: 'anim-poi-ground-glow',
    type: 'circle',
    source: 'animation-poi-markers-source',
    paint: {
      'circle-radius': 26,
      'circle-color': ['get', 'ringColor'],
      'circle-opacity': 0.35,
      'circle-pitch-alignment': 'map',
    },
  });

  // Ground anchor disc with solid border
  map.addLayer({
    id: 'anim-poi-ground-ring',
    type: 'circle',
    source: 'animation-poi-markers-source',
    paint: {
      'circle-radius': 16,
      'circle-color': ['get', 'color'],
      'circle-opacity': 0.9,
      'circle-stroke-width': 3,
      'circle-stroke-color': '#ffffff',
      'circle-pitch-alignment': 'map',
    },
  });

  // Foreground badge
  map.addLayer({
    id: 'anim-poi-core-badge',
    type: 'circle',
    source: 'animation-poi-markers-source',
    paint: {
      'circle-radius': 14,
      'circle-color': ['get', 'color'],
      'circle-stroke-width': 2.5,
      'circle-stroke-color': '#ffffff',
      'circle-pitch-alignment': 'viewport',
    },
  });

  // Icon Letter ("A" / "B" / "⇄")
  map.addLayer({
    id: 'anim-poi-letter',
    type: 'symbol',
    source: 'animation-poi-markers-source',
    layout: {
      'text-field': ['get', 'letter'],
      'text-size': 13,
      'text-font': ['Open Sans Bold', 'Arial Unicode MS Bold'],
      'text-allow-overlap': true,
      'text-ignore-placement': true,
    },
    paint: {
      'text-color': '#ffffff',
    },
  });

  // Title Label ("PUNTO A · INICIO", "PUNTO B · DESTINO")
  map.addLayer({
    id: 'anim-poi-label',
    type: 'symbol',
    source: 'animation-poi-markers-source',
    layout: {
      'text-field': ['get', 'title'],
      'text-size': 11,
      'text-font': ['Open Sans Bold', 'Arial Unicode MS Bold'],
      'text-offset': [0, 2.0],
      'text-anchor': 'top',
      'text-allow-overlap': true,
      'text-ignore-placement': true,
    },
    paint: {
      'text-color': '#ffffff',
      'text-halo-color': '#0f172a',
      'text-halo-width': 3,
    },
  });

  // --- 3. Live Ground Beacon for Current Vehicle / Pedestrian ---
  map.addSource('animation-vehicle-tracker-source', {
    type: 'geojson',
    data: {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: startCoords },
      properties: { color: sample.lineColor },
    },
  });

  map.addLayer({
    id: 'anim-vehicle-pulse-glow',
    type: 'circle',
    source: 'animation-vehicle-tracker-source',
    paint: {
      'circle-radius': 18,
      'circle-color': ['get', 'color'],
      'circle-opacity': 0.4,
      'circle-pitch-alignment': 'map',
    },
  });

  // --- 4. Add 3D Three.js Bus & Pedestrian CustomLayer ---
  const threeLayer = new ThreeBusLayer();
  threeLayerRef.current = threeLayer;
  map.addLayer(threeLayer);
  synchronizeMapToSample(map, threeLayer, sample);

  onReady();
}
