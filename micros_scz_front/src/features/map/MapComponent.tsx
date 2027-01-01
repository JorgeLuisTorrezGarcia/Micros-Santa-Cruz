import type { Coordinates } from '../../domain/geo.ts';
import React, { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import { MAP_STYLES, type MapStyleKey } from '../../shared/map/map-styles.ts';
import type { MapComponentProps } from './map-types.ts';
import { initializeBaseMapLayers } from './base-layers.ts';
import { useMapDataLayers } from './useMapDataLayers.ts';
import { useMapMarkers } from './useMapMarkers.ts';
import { useMapCapture } from './useMapCapture.ts';
import { useMapTracking } from './useMapTracking.ts';

// Configure MapLibre to use local worker URL
if (typeof window !== 'undefined') {
  maplibregl.setWorkerUrl('/maplibre-gl-worker.mjs');
}

export const MapComponent: React.FC<MapComponentProps> = ({
  geoJsonData,
  visibleRouteIds,
  highlightedRouteId,
  pointP,
  pointA,
  pointB,
  activeTrip,
  selectedPOI,
  activeMode,
  liveLocation,
  isLiveLocationActive,
  onMapClickPoint,
  onSelectRoute,
  searchRadiusMeters = 500,
  mapStyle,
  onMapStyleChange,
  customDataset,
  businessResults = [],
  onBusinessDirections,
  onLocationLongPress,
  locationCardCoords = null,
  onRegisterCaptureMap,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const mapViewRef = useRef<{
    center: [number, number];
    zoom: number;
    bearing: number;
    pitch: number;
  } | null>(null);

  // Callback refs to prevent stale closures in MapLibre event listeners
  const onMapClickPointRef = useRef(onMapClickPoint);
  onMapClickPointRef.current = onMapClickPoint;
  const onSelectRouteRef = useRef(onSelectRoute);
  onSelectRouteRef.current = onSelectRoute;
  const onLocationLongPressRef = useRef(onLocationLongPress);
  onLocationLongPressRef.current = onLocationLongPress;

  // Markers refs for smooth updates without tearing down the map
  const markerARef = useRef<maplibregl.Marker | null>(null);
  const markerBRef = useRef<maplibregl.Marker | null>(null);
  const markerPRef = useRef<maplibregl.Marker | null>(null);
  const markerPOIRef = useRef<maplibregl.Marker | null>(null);
  const businessMarkersRef = useRef<maplibregl.Marker[]>([]);
  const markerUserLocationRef = useRef<maplibregl.Marker | null>(null);
  const locationMarkerRef = useRef<maplibregl.Marker | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressStartRef = useRef<{ x: number; y: number } | null>(null);
  const longPressTriggeredRef = useRef(false);

  useMapCapture({
    mapRef, mapLoaded, onRegisterCaptureMap, markerARef, markerBRef, markerPRef,
    markerPOIRef, markerUserLocationRef, locationMarkerRef, businessMarkersRef,
  });

  const mapInitialDataRef = useRef({ geoJsonData, customDataset });
  useEffect(() => {
    mapInitialDataRef.current = { geoJsonData, customDataset };
  }, [geoJsonData, customDataset]);

  // Initialize MapLibre GL
  useEffect(() => {
    if (!mapContainerRef.current) return;
    setMapLoaded(false);

    // Default center: Plaza 24 de Septiembre, Santa Cruz de la Sierra
    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: MAP_STYLES[mapStyle].url,
      center: mapViewRef.current?.center ?? [-63.1821, -17.7833],
      zoom: mapViewRef.current?.zoom ?? 12.5,
      bearing: mapViewRef.current?.bearing ?? 0,
      pitch: mapViewRef.current?.pitch ?? 0,
      maxZoom: 19,
      minZoom: 9,
      attributionControl: false,
      preserveDrawingBuffer: true,
    } as any);

    map.addControl(
      new maplibregl.AttributionControl({ compact: true }),
      'bottom-right'
    );
    map.addControl(
      new maplibregl.NavigationControl({ showCompass: true, visualizePitch: true }),
      'top-right'
    );

    const handleMapClick = (e: maplibregl.MapMouseEvent) => {
      if (longPressTriggeredRef.current) {
        longPressTriggeredRef.current = false;
        return;
      }
      const clickedCoords: Coordinates = [e.lngLat.lng, e.lngLat.lat];
      onMapClickPointRef.current(clickedCoords);
    };
    const handleMapLoad = () => {
      initializeBaseMapLayers(
        map,
        mapInitialDataRef.current.geoJsonData,
        mapInitialDataRef.current.customDataset,
        mapStyle,
        setMapLoaded
      );
    };
    map.on('load', handleMapLoad);

    // Map Click handler for picking points
    map.on('click', handleMapClick);

    mapRef.current = map;

    return () => {
      const center = map.getCenter();
      mapViewRef.current = {
        center: center.toArray(),
        zoom: map.getZoom(),
        bearing: map.getBearing(),
        pitch: map.getPitch(),
      };
      for (const ref of [markerARef, markerBRef, markerPRef, markerPOIRef, markerUserLocationRef, locationMarkerRef]) {
        ref.current?.remove();
        ref.current = null;
      }
      map.off('load', handleMapLoad);
      map.off('click', handleMapClick);
      map.remove();
      mapRef.current = null;
    };
  }, [mapStyle]);

  useEffect(() => {
    if (!mapLoaded || !mapRef.current || !mapContainerRef.current) return;
    const container = mapContainerRef.current;
    const map = mapRef.current;

    const clearLongPress = () => {
      if (longPressTimerRef.current !== null) {
        window.clearTimeout(longPressTimerRef.current);
        longPressTimerRef.current = null;
      }
    };
    const handlePointerDown = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      if ((event.target as HTMLElement).closest('.maplibregl-marker')) return;
      clearLongPress();
      longPressStartRef.current = { x: event.clientX, y: event.clientY };
      longPressTimerRef.current = window.setTimeout(() => {
        if (!longPressStartRef.current) return;
        const rect = container.getBoundingClientRect();
        const point = map.unproject([
          longPressStartRef.current.x - rect.left,
          longPressStartRef.current.y - rect.top,
        ]);
        longPressTriggeredRef.current = true;
        onLocationLongPressRef.current?.([point.lng, point.lat]);
        window.setTimeout(() => {
          longPressTriggeredRef.current = false;
        }, 800);
      }, 520);
    };
    const handlePointerMove = (event: PointerEvent) => {
      if (!longPressStartRef.current) return;
      const distance = Math.hypot(
        event.clientX - longPressStartRef.current.x,
        event.clientY - longPressStartRef.current.y
      );
      if (distance > 12) clearLongPress();
    };
    const handlePointerUp = () => {
      clearLongPress();
      longPressStartRef.current = null;
    };
    const handleContextMenu = (event: MouseEvent) => {
      event.preventDefault();
      const rect = container.getBoundingClientRect();
      const point = map.unproject([
        event.clientX - rect.left,
        event.clientY - rect.top,
      ]);
      longPressTriggeredRef.current = true;
      onLocationLongPressRef.current?.([point.lng, point.lat]);
      window.setTimeout(() => {
        longPressTriggeredRef.current = false;
      }, 800);
    };

    container.addEventListener('pointerdown', handlePointerDown);
    container.addEventListener('pointermove', handlePointerMove);
    container.addEventListener('pointerup', handlePointerUp);
    container.addEventListener('pointercancel', handlePointerUp);
    container.addEventListener('contextmenu', handleContextMenu);
    return () => {
      clearLongPress();
      container.removeEventListener('pointerdown', handlePointerDown);
      container.removeEventListener('pointermove', handlePointerMove);
      container.removeEventListener('pointerup', handlePointerUp);
      container.removeEventListener('pointercancel', handlePointerUp);
      container.removeEventListener('contextmenu', handleContextMenu);
      longPressStartRef.current = null;
    };
  }, [mapLoaded]);

  useEffect(() => {
    if (!mapLoaded || !mapRef.current) return;

    const map = mapRef.current;
    const handleRouteClick = (e: maplibregl.MapLayerMouseEvent) => {
      if (e.features && e.features[0]) {
        const props = e.features[0].properties;
        if (props && props.id) {
          onSelectRouteRef.current(props.id);
        }
      }
    };
    const handleRouteMouseEnter = () => {
      map.getCanvas().style.cursor = 'pointer';
    };
    const handleRouteMouseLeave = () => {
      map.getCanvas().style.cursor = '';
    };

    map.on('click', 'routes-line-base', handleRouteClick);
    map.on('mouseenter', 'routes-line-base', handleRouteMouseEnter);
    map.on('mouseleave', 'routes-line-base', handleRouteMouseLeave);

    return () => {
      map.off('click', 'routes-line-base', handleRouteClick);
      map.off('mouseenter', 'routes-line-base', handleRouteMouseEnter);
      map.off('mouseleave', 'routes-line-base', handleRouteMouseLeave);
    };
  }, [mapLoaded]);

  useMapDataLayers({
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
  });

  useMapMarkers({
    mapStyle,
    mapRef,
    markerARef,
    markerBRef,
    markerPRef,
    markerPOIRef,
    locationMarkerRef,
    pointA,
    pointB,
    pointP,
    selectedPOI,
    locationCardCoords,
  });

  useMapTracking({
    mapRef, mapLoaded, liveLocation, isLiveLocationActive, businessResults,
    onBusinessDirections,
    businessMarkersRef, markerUserLocationRef, locationMarkerRef,
  });

  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-950">
      {/* MapLibre WebGL canvas container */}
      <div
        ref={mapContainerRef}
        className="w-full h-full"
        style={{ width: '100%', height: '100%' }}
      />

      {/* Style Switcher pill in top left */}
      <div className="absolute top-3 left-3 z-10 hidden sm:flex items-center bg-slate-900/85 backdrop-blur-md rounded-xl p-1 border border-white/10 shadow-lg text-xs">
        {(Object.keys(MAP_STYLES) as MapStyleKey[]).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={mapStyle === key}
            onClick={() => onMapStyleChange(key)}
            className={`px-2.5 py-1.5 rounded-lg font-medium transition ${
              mapStyle === key
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            {MAP_STYLES[key].name}
          </button>
        ))}
      </div>
    </div>
  );
};
