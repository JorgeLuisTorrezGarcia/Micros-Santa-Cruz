import type {
  BusinessLocationItem,
  BusinessSearchResult,
} from '../../domain/businesses.ts';
import type { Coordinates } from '../../domain/geo.ts';
import type { POIItem } from '../../domain/places.ts';
import type { TripOption } from '../../domain/transit.ts';
import React from 'react';
import * as maplibregl from 'maplibre-gl';
import type { MapStyleKey } from '../../shared/map/map-styles.ts';
import type { RouteGeoJson, CustomDatasetConfig } from '../../domain/transit.ts';
import type { AppTab } from '../../shared/navigation.ts';

export interface MapComponentProps {
  geoJsonData: RouteGeoJson | null;
  visibleRouteIds: Set<string>;
  highlightedRouteId: string | null;
  pointP: Coordinates | null;
  pointA: Coordinates | null;
  pointB: Coordinates | null;
  activeTrip: TripOption | null;
  selectedPOI: POIItem | null;
  activeMode: AppTab;
  routeTarget: 'A' | 'B';
  liveLocation: Coordinates | null;
  isLiveLocationActive: boolean;
  onMapClickPoint: (coords: Coordinates) => void;
  onSelectRoute: (routeId: string) => void;
  searchRadiusMeters?: number;
  mapStyle: MapStyleKey;
  onMapStyleChange: (style: MapStyleKey) => void;
  customDataset?: Pick<CustomDatasetConfig, 'geoJson' | 'isVisible' | 'color'>;
  businessResults?: BusinessSearchResult[];
  onBusinessDirections?: (
    business: BusinessSearchResult,
    location: BusinessLocationItem
  ) => void;
  onLocationLongPress?: (coords: Coordinates) => void;
  locationCardCoords?: Coordinates | null;
  onRegisterCaptureMap?: (captureFn: (options?: { hidePins?: boolean }) => Promise<string>) => void;
}

export interface MapMarkerOptions {
  mapStyle: MapStyleKey;
  mapRef: { current: maplibregl.Map | null };
  markerARef: { current: maplibregl.Marker | null };
  markerBRef: { current: maplibregl.Marker | null };
  markerPRef: { current: maplibregl.Marker | null };
  markerPOIRef: { current: maplibregl.Marker | null };
  locationMarkerRef: { current: maplibregl.Marker | null };
  pointA: Coordinates | null;
  pointB: Coordinates | null;
  pointP: Coordinates | null;
  selectedPOI: POIItem | null;
  locationCardCoords: Coordinates | null;
}

export interface MapTrackingRefs {
  mapRef: React.RefObject<maplibregl.Map | null>;
  mapLoaded: boolean;
  markerUserLocationRef: React.RefObject<maplibregl.Marker | null>;
  locationMarkerRef: React.RefObject<maplibregl.Marker | null>;
  businessMarkersRef: React.RefObject<maplibregl.Marker[]>;
}
