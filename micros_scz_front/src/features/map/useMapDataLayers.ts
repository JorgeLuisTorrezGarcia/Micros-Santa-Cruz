import type { Coordinates } from '../../domain/geo.ts';
import type { TripOption } from '../../domain/transit.ts';
import React, { useEffect } from 'react';
import * as maplibregl from 'maplibre-gl';
import type { MapComponentProps } from './map-types.ts';

interface MapDataLayerOptions {
  mapRef: React.RefObject<maplibregl.Map | null>;
  mapLoaded: boolean;
  geoJsonData: MapComponentProps['geoJsonData'];
  visibleRouteIds: Set<string>;
  highlightedRouteId: string | null;
  activeTrip: TripOption | null;
  activeMode: MapComponentProps['activeMode'];
  pointP: Coordinates | null;
  searchRadiusMeters: number;
  customDataset: MapComponentProps['customDataset'];
}

export function useMapDataLayers({
  mapRef,
  mapLoaded,
  geoJsonData,
  visibleRouteIds,
  highlightedRouteId,
  activeTrip,
  activeMode,
  pointP,
  searchRadiusMeters,
  customDataset,
}: MapDataLayerOptions) {
  // Update GeoJSON source when data changes
  useEffect(() => {
    if (!mapLoaded || !mapRef.current) return;
    const source = mapRef.current.getSource('all-routes') as maplibregl.GeoJSONSource;
    if (source && geoJsonData) {
      source.setData(geoJsonData);
    }
  }, [geoJsonData, mapLoaded, mapRef]);

  // Filter visible routes on the map (suppress full bus routes while viewing an A->B calculated trip)
  useEffect(() => {
    if (!mapLoaded || !mapRef.current) return;
    const map = mapRef.current;

    const suppressFullRoutes = activeTrip !== null && activeMode === 'route';

    if (suppressFullRoutes || visibleRouteIds.size === 0) {
      map.setFilter('routes-line-base', ['==', ['get', 'id'], '__NONE__'] as any);
      map.setFilter('routes-arrows', ['==', ['get', 'id'], '__NONE__'] as any);
      map.setFilter('routes-line-labels', ['==', ['get', 'id'], '__NONE__'] as any);
    } else {
      const filterExpr: any = [
        'in',
        ['get', 'id'],
        ['literal', Array.from(visibleRouteIds)],
      ];
      map.setFilter('routes-line-base', filterExpr);
      map.setFilter('routes-arrows', filterExpr);
      map.setFilter('routes-line-labels', filterExpr);
    }
  }, [visibleRouteIds, activeTrip, activeMode, mapLoaded, mapRef]);

  // Update highlighted route and zoom to it
  useEffect(() => {
    if (!mapLoaded || !mapRef.current) return;
    const map = mapRef.current;
    const source = map.getSource('highlighted-route') as maplibregl.GeoJSONSource;
    if (!source) return;

    const suppressFullRoutes = activeTrip !== null && activeMode === 'route';

    // Do NOT draw highlighted route if it is not in visibleRouteIds or A->B trip is active
    if (
      suppressFullRoutes ||
      !highlightedRouteId ||
      !visibleRouteIds.has(highlightedRouteId) ||
      !geoJsonData ||
      !geoJsonData.features
    ) {
      source.setData({ type: 'FeatureCollection', features: [] });
      return;
    }

    const feature = geoJsonData.features.find(
      (f) => f.properties?.id === highlightedRouteId
    );

    if (feature && feature.geometry?.coordinates) {
      source.setData({
        type: 'FeatureCollection',
        features: [feature],
      });

      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (const c of feature.geometry.coordinates) {
        if (c[0] < minX) minX = c[0];
        if (c[0] > maxX) maxX = c[0];
        if (c[1] < minY) minY = c[1];
        if (c[1] > maxY) maxY = c[1];
      }
      if (minX !== Infinity) {
        map.fitBounds(
          [
            [minX, minY],
            [maxX, maxY],
          ],
          {
            padding: { top: 80, bottom: 80, left: window.innerWidth > 768 ? 420 : 40, right: 40 },
            maxZoom: 15,
            duration: 800,
          }
        );
      }
    } else {
      source.setData({ type: 'FeatureCollection', features: [] });
    }
  }, [highlightedRouteId, visibleRouteIds, activeTrip, activeMode, geoJsonData, mapLoaded, mapRef]);

  // Update Trip segments on the map and fit bounds
  useEffect(() => {
    if (!mapLoaded || !mapRef.current) return;
    const map = mapRef.current;
    const source = map.getSource('trip-segments') as maplibregl.GeoJSONSource;
    if (!source) return;

    if (!activeTrip) {
      source.setData({ type: 'FeatureCollection', features: [] });
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const features: any[] = [];
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

    const expandBbox = (coords: Coordinates[]) => {
      for (const c of coords) {
        if (c[0] < minX) minX = c[0];
        if (c[0] > maxX) maxX = c[0];
        if (c[1] < minY) minY = c[1];
        if (c[1] > maxY) maxY = c[1];
      }
    };

    // Add walking segments
    activeTrip.walkSegments.forEach((w, idx) => {
      const walkCoords =
        w.pathCoordinates && w.pathCoordinates.length > 0
          ? w.pathCoordinates
          : [w.from, w.to];
      expandBbox(walkCoords);
      features.push({
        type: 'Feature',
        geometry: {
          type: 'LineString',
          coordinates: walkCoords,
        },
        properties: {
          isWalk: true,
          color: '#0f172a',
          id: `walk-${idx}`,
        },
      });
    });

    // Add transit legs with line name labels
    activeTrip.legs.forEach((leg, idx) => {
      expandBbox(leg.pathCoordinates);
      const isShortLeg = leg.rideDistanceMeters < 450;
      features.push({
        type: 'Feature',
        geometry: {
          type: 'LineString',
          coordinates: leg.pathCoordinates,
        },
        properties: {
          isWalk: false,
          isLabelPoint: false,
          useLineLabel: !isShortLeg,
          color: leg.color,
          label: leg.routeLabel,
          id: `leg-${idx}`,
        },
      });

      if (isShortLeg && leg.pathCoordinates.length >= 2) {
        const midIdx = Math.floor(leg.pathCoordinates.length / 2);
        const midCoord = leg.pathCoordinates[midIdx];
        features.push({
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: midCoord,
          },
          properties: {
            isWalk: false,
            isLabelPoint: true,
            useLineLabel: false,
            label: leg.routeLabel,
            id: `leg-label-${idx}`,
          },
        });
      }
    });

    source.setData({
      type: 'FeatureCollection',
      features,
    });

    if (minX !== Infinity) {
      map.fitBounds(
        [
          [minX, minY],
          [maxX, maxY],
        ],
        {
          padding: { top: 80, bottom: 80, left: window.innerWidth > 768 ? 420 : 40, right: 40 },
          maxZoom: 15,
          duration: 900,
        }
      );
    }
  }, [activeTrip, mapLoaded, mapRef]);

  // Update search radius circle when in "near" mode and pointP is set
  useEffect(() => {
    if (!mapLoaded || !mapRef.current) return;
    const source = mapRef.current.getSource('radius-circle') as maplibregl.GeoJSONSource;
    if (!source) return;

    if (activeMode !== 'near' || !pointP) {
      source.setData({ type: 'FeatureCollection', features: [] });
      return;
    }

    // Generate circle polygon approximation (64 points)
    const [centerLon, centerLat] = pointP;
    const points: Coordinates[] = [];
    const radiusKm = searchRadiusMeters / 1000;
    const degLat = radiusKm / 111.32;
    const degLon = radiusKm / (111.32 * Math.cos((centerLat * Math.PI) / 180));

    for (let i = 0; i <= 64; i++) {
      const angle = (i * 2 * Math.PI) / 64;
      const x = centerLon + degLon * Math.cos(angle);
      const y = centerLat + degLat * Math.sin(angle);
      points.push([x, y]);
    }

    source.setData({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: {
            type: 'Polygon',
            coordinates: [points],
          },
          properties: {},
        },
      ],
    });
  }, [pointP, searchRadiusMeters, activeMode, mapLoaded, mapRef]);

  // Synchronize isolated custom-user-dataset layer
  useEffect(() => {
    if (!mapLoaded || !mapRef.current) return;
    const map = mapRef.current;
    const source = map.getSource('custom-user-dataset') as maplibregl.GeoJSONSource;
    if (!source) return;

    if (!customDataset || !customDataset.isVisible || !customDataset.geoJson) {
      source.setData({ type: 'FeatureCollection', features: [] });
      return;
    }

    source.setData(customDataset.geoJson);

    // Update paint color dynamically
    const layerColor = customDataset.color || '#8b5cf6';
    if (map.getLayer('custom-dataset-lines')) {
      map.setPaintProperty('custom-dataset-lines', 'line-color', layerColor);
    }
    if (map.getLayer('custom-dataset-fill')) {
      map.setPaintProperty('custom-dataset-fill', 'fill-color', layerColor);
    }
    if (map.getLayer('custom-dataset-points')) {
      map.setPaintProperty('custom-dataset-points', 'circle-color', layerColor);
    }
  }, [customDataset, mapLoaded, mapRef]);
}
