import React from 'react';
import * as maplibregl from 'maplibre-gl';
import type { MapStyleKey } from '../../shared/map/map-styles.ts';
import type { MapComponentProps } from './map-types.ts';

export function initializeBaseMapLayers(
  map: maplibregl.Map,
  geoJsonData: MapComponentProps['geoJsonData'],
  customDataset: MapComponentProps['customDataset'],
  currentStyle: MapStyleKey,
  setMapLoaded: React.Dispatch<React.SetStateAction<boolean>>
) {
  // 1. Generate directional arrow icon
  const canvas = document.createElement('canvas');
  canvas.width = 24;
  canvas.height = 24;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(4, 3);
    ctx.lineTo(21, 12);
    ctx.lineTo(4, 21);
    ctx.lineTo(9, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const imgData = ctx.getImageData(0, 0, 24, 24);
    map.addImage('arrow-dir', imgData);
  }

  // 2. Add Sources
  map.addSource('all-routes', {
    type: 'geojson',
    data: geoJsonData || { type: 'FeatureCollection', features: [] },
  });

  map.addSource('highlighted-route', {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: [] },
  });

  map.addSource('trip-segments', {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: [] },
  });

  map.addSource('radius-circle', {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: [] },
  });

  map.addSource('custom-user-dataset', {
    type: 'geojson',
    data: customDataset?.geoJson || { type: 'FeatureCollection', features: [] },
  });

  // 3. Add Layers

  // Radius circle layer (visualizes search radius around point P)
  map.addLayer({
    id: 'radius-circle-fill',
    type: 'fill',
    source: 'radius-circle',
    paint: {
      'fill-color': '#0284c7',
      'fill-opacity': 0.12,
    },
  });

  map.addLayer({
    id: 'radius-circle-line',
    type: 'line',
    source: 'radius-circle',
    paint: {
      'line-color': '#0284c7',
      'line-width': 2,
      'line-dasharray': [2, 2],
    },
  });

  // Base Routes Line Layer
  map.addLayer({
    id: 'routes-line-base',
    type: 'line',
    source: 'all-routes',
    layout: {
      'line-cap': 'round',
      'line-join': 'round',
    },
    paint: {
      'line-color': ['get', 'color'],
      'line-width': [
        'interpolate',
        ['linear'],
        ['zoom'],
        10,
        2,
        14,
        3.5,
        18,
        6,
      ],
      'line-opacity': 0.8,
    },
  });

  // Directional Arrows
  map.addLayer({
    id: 'routes-arrows',
    type: 'symbol',
    source: 'all-routes',
    layout: {
      'symbol-placement': 'line',
      'symbol-spacing': 90,
      'icon-image': 'arrow-dir',
      'icon-size': 0.5,
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
    },
  });

  // Detect valid fonts from active MapLibre style to prevent 404 glyph requests
  const styleLayers = map.getStyle()?.layers || [];
  let detectedBoldFont: string[] = currentStyle === 'positron'
    ? ['Montserrat SemiBold', 'Open Sans Bold', 'Noto Sans Regular', 'Noto Sans CJK JP Regular']
    : ['Noto Sans Bold'];
  let detectedRegularFont: string[] = currentStyle === 'positron'
    ? ['Montserrat Medium', 'Open Sans Regular', 'Noto Sans Regular', 'Noto Sans CJK JP Regular']
    : ['Noto Sans Regular'];

  for (const layer of styleLayers) {
    const tf = (layer as { layout?: { 'text-font'?: unknown } }).layout?.['text-font'];
    if (Array.isArray(tf) && tf.every((f) => typeof f === 'string')) {
      const joined = tf.join(' ').toLowerCase();
      if (joined.includes('bold') || joined.includes('semibold')) {
        detectedBoldFont = tf as string[];
      } else if (joined.includes('regular') || joined.includes('medium')) {
        detectedRegularFont = tf as string[];
      }
    }
  }

  // Line Labels (Visible on close zoom >= 14 to avoid visual clutter)
  map.addLayer({
    id: 'routes-line-labels',
    type: 'symbol',
    source: 'all-routes',
    minzoom: 14,
    layout: {
      'symbol-placement': 'line',
      'symbol-spacing': 180,
      'text-field': ['get', 'label'],
      'text-size': 11.5,
      'text-font': detectedRegularFont,
      'text-allow-overlap': false,
      'text-ignore-placement': false,
      'text-keep-upright': true,
    },
    paint: {
      'text-color': '#0f172a',
      'text-halo-color': '#ffffff',
      'text-halo-width': 2.5,
    },
  });

  // Highlighted Route Glow Outer
  map.addLayer({
    id: 'routes-highlight-halo',
    type: 'line',
    source: 'highlighted-route',
    layout: {
      'line-cap': 'round',
      'line-join': 'round',
    },
    paint: {
      'line-color': '#ffffff',
      'line-width': 10,
      'line-opacity': 0.9,
    },
  });

  // Highlighted Route Inner Solid
  map.addLayer({
    id: 'routes-highlight-core',
    type: 'line',
    source: 'highlighted-route',
    layout: {
      'line-cap': 'round',
      'line-join': 'round',
    },
    paint: {
      'line-color': ['get', 'color'],
      'line-width': 5.5,
      'line-opacity': 1.0,
    },
  });

  // Trip Plan: Bus ride segments
  map.addLayer({
    id: 'trip-bus-halo',
    type: 'line',
    source: 'trip-segments',
    filter: ['all', ['==', ['get', 'isWalk'], false], ['!=', ['get', 'isLabelPoint'], true]],
    paint: {
      'line-color': '#ffffff',
      'line-width': 10,
      'line-opacity': 0.9,
    },
  });

  map.addLayer({
    id: 'trip-bus-line',
    type: 'line',
    source: 'trip-segments',
    filter: ['all', ['==', ['get', 'isWalk'], false], ['!=', ['get', 'isLabelPoint'], true]],
    layout: {
      'line-cap': 'round',
      'line-join': 'round',
    },
    paint: {
      'line-color': ['get', 'color'],
      'line-width': 6,
      'line-opacity': 1,
    },
  });

  map.addLayer({
    id: 'trip-bus-arrows',
    type: 'symbol',
    source: 'trip-segments',
    filter: ['all', ['==', ['get', 'isWalk'], false], ['!=', ['get', 'isLabelPoint'], true]],
    layout: {
      'symbol-placement': 'line',
      'symbol-spacing': 70,
      'icon-image': 'arrow-dir',
      'icon-size': 0.6,
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
    },
  });

  // Trip Plan: Walking segments (white casing + crisp dashed black line following streets)
  map.addLayer({
    id: 'trip-walk-halo',
    type: 'line',
    source: 'trip-segments',
    filter: ['==', ['get', 'isWalk'], true],
    layout: {
      'line-cap': 'round',
      'line-join': 'round',
    },
    paint: {
      'line-color': '#ffffff',
      'line-width': 7.5,
      'line-opacity': 0.85,
    },
  });

  map.addLayer({
    id: 'trip-walk-line',
    type: 'line',
    source: 'trip-segments',
    filter: ['==', ['get', 'isWalk'], true],
    layout: {
      'line-join': 'round',
    },
    paint: {
      'line-color': '#0f172a',
      'line-width': 4,
      'line-dasharray': [1.6, 1.4],
    },
  });

  // Calculated Trip Bus Line Name Labels (along the route)
  map.addLayer({
    id: 'trip-bus-labels',
    type: 'symbol',
    source: 'trip-segments',
    filter: ['all', ['==', ['get', 'isWalk'], false], ['==', ['get', 'useLineLabel'], true]],
    layout: {
      'symbol-placement': 'line',
      'symbol-spacing': 130,
      'text-field': ['get', 'label'],
      'text-size': 13.5,
      'text-font': detectedBoldFont,
      'text-allow-overlap': true,
      'text-ignore-placement': true,
      'text-keep-upright': true,
      'text-max-angle': 45,
    },
    paint: {
      'text-color': '#0f172a',
      'text-halo-color': '#ffffff',
      'text-halo-width': 3.5,
    },
  });

  // Fallback midpoint label for short bus legs so line name is always visible on the route
  map.addLayer({
    id: 'trip-bus-point-labels',
    type: 'symbol',
    source: 'trip-segments',
    filter: ['==', ['get', 'isLabelPoint'], true],
    layout: {
      'symbol-placement': 'point',
      'text-field': ['get', 'label'],
      'text-size': 13.5,
      'text-font': detectedBoldFont,
      'text-allow-overlap': true,
      'text-ignore-placement': true,
    },
    paint: {
      'text-color': '#0f172a',
      'text-halo-color': '#ffffff',
      'text-halo-width': 3.5,
    },
  });

  // Highlighted Route Label (Always visible at any zoom when a route is focused)
  map.addLayer({
    id: 'routes-highlight-labels',
    type: 'symbol',
    source: 'highlighted-route',
    layout: {
      'symbol-placement': 'line',
      'symbol-spacing': 150,
      'text-field': ['get', 'label'],
      'text-size': 13,
      'text-font': detectedBoldFont,
      'text-allow-overlap': true,
      'text-ignore-placement': true,
      'text-keep-upright': true,
    },
    paint: {
      'text-color': '#0f172a',
      'text-halo-color': '#ffffff',
      'text-halo-width': 3,
    },
  });

  // Isolated Custom Dataset Layers (Lines, Polygons, Points from user uploads in Dataset tab)
  map.addLayer({
    id: 'custom-dataset-fill',
    type: 'fill',
    source: 'custom-user-dataset',
    filter: ['==', '$type', 'Polygon'],
    paint: {
      'fill-color': customDataset?.color || '#8b5cf6',
      'fill-opacity': 0.25,
    },
  });

  map.addLayer({
    id: 'custom-dataset-lines',
    type: 'line',
    source: 'custom-user-dataset',
    layout: {
      'line-cap': 'round',
      'line-join': 'round',
    },
    paint: {
      'line-color': customDataset?.color || '#8b5cf6',
      'line-width': 3.5,
      'line-opacity': 0.85,
    },
  });

  map.addLayer({
    id: 'custom-dataset-points',
    type: 'circle',
    source: 'custom-user-dataset',
    filter: ['==', '$type', 'Point'],
    paint: {
      'circle-color': customDataset?.color || '#8b5cf6',
      'circle-radius': 6,
      'circle-stroke-width': 2,
      'circle-stroke-color': '#ffffff',
    },
  });

  setMapLoaded(true);

  // Auto-fit to routes on first load
  if (geoJsonData && geoJsonData.features && geoJsonData.features.length > 0) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const f of geoJsonData.features) {
      const coords = f.geometry?.coordinates || [];
      for (const c of coords) {
        if (c[0] < minX) minX = c[0];
        if (c[0] > maxX) maxX = c[0];
        if (c[1] < minY) minY = c[1];
        if (c[1] > maxY) maxY = c[1];
      }
    }
    if (minX !== Infinity) {
      map.fitBounds(
        [
          [minX, minY],
          [maxX, maxY],
        ],
        { padding: { top: 60, bottom: 60, left: 420, right: 60 }, duration: 1000 }
      );
    }
  }
}
