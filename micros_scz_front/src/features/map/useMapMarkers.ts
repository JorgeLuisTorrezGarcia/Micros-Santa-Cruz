import { useEffect } from 'react';
import * as maplibregl from 'maplibre-gl';
import type { MapMarkerOptions } from './map-types.ts';

export function useMapMarkers({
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
}: MapMarkerOptions) {
  // Marker helper
  const createMarkerElement = (
    label: string,
    bgColor: string,
    icon: string
  ): HTMLElement => {
    const el = document.createElement('div');
    el.className = 'group relative flex items-center justify-center cursor-pointer';
    el.innerHTML = `
      <div style="background-color: ${bgColor}" class="w-8 h-8 rounded-full border-2 border-white shadow-xl flex items-center justify-center font-bold text-white text-xs transform transition hover:scale-115">
        ${icon}
      </div>
      <div class="absolute -top-7 px-2 py-0.5 bg-slate-900/90 text-white text-[11px] font-semibold rounded-md shadow-md whitespace-nowrap pointer-events-none opacity-90">
      </div>
    `;
    el.lastElementChild!.textContent = label;
    return el;
  };

  // Sync Point A Marker
  useEffect(() => {
    if (!mapRef.current) return;
    if (pointA) {
      if (!markerARef.current) {
        const el = createMarkerElement('A - Origen', '#16a34a', 'A');
        markerARef.current = new maplibregl.Marker({ element: el })
          .setLngLat(pointA)
          .addTo(mapRef.current);
      } else {
        markerARef.current.setLngLat(pointA);
      }
    } else {
      if (markerARef.current) {
        markerARef.current.remove();
        markerARef.current = null;
      }
    }
  }, [pointA, mapRef, mapStyle]);

  // Sync Point B Marker
  useEffect(() => {
    if (!mapRef.current) return;
    if (pointB) {
      if (!markerBRef.current) {
        const el = createMarkerElement('B - Destino', '#dc2626', 'B');
        markerBRef.current = new maplibregl.Marker({ element: el })
          .setLngLat(pointB)
          .addTo(mapRef.current);
      } else {
        markerBRef.current.setLngLat(pointB);
      }
    } else {
      if (markerBRef.current) {
        markerBRef.current.remove();
        markerBRef.current = null;
      }
    }
  }, [pointB, mapRef, mapStyle]);

  // Sync Point P Marker (Nearby query point)
  useEffect(() => {
    if (!mapRef.current) return;
    if (pointP) {
      if (!markerPRef.current) {
        const targetSvg = `<svg class="w-4 h-4 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>`;
        const el = createMarkerElement('Punto de Consulta', '#0284c7', targetSvg);
        markerPRef.current = new maplibregl.Marker({ element: el })
          .setLngLat(pointP)
          .addTo(mapRef.current);
      } else {
        markerPRef.current.setLngLat(pointP);
      }
    } else {
      if (markerPRef.current) {
        markerPRef.current.remove();
        markerPRef.current = null;
      }
    }
  }, [pointP, mapRef, mapStyle]);

  // Sync selected POI Marker
  useEffect(() => {
    if (!mapRef.current) return;
    if (selectedPOI) {
      if (!markerPOIRef.current) {
        const pinSvg = `<svg class="w-4 h-4 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>`;
        const el = createMarkerElement(selectedPOI.name, '#8b5cf6', pinSvg);
        markerPOIRef.current = new maplibregl.Marker({ element: el })
          .setLngLat([selectedPOI.lon, selectedPOI.lat])
          .addTo(mapRef.current);
      } else {
        markerPOIRef.current.getElement().lastElementChild!.textContent = selectedPOI.name;
        markerPOIRef.current.setLngLat([selectedPOI.lon, selectedPOI.lat]);
      }
    } else {
      if (markerPOIRef.current) {
        markerPOIRef.current.remove();
        markerPOIRef.current = null;
      }
    }
  }, [selectedPOI, mapRef, mapStyle]);

  // Selected map point shown by the long-press location card
  useEffect(() => {
    if (!mapRef.current) return;
    if (locationCardCoords) {
      if (!locationMarkerRef.current) {
        const el = document.createElement('div');
        el.className = 'relative flex h-12 w-12 items-center justify-center';
        el.setAttribute('aria-label', 'Punto seleccionado');
        el.innerHTML = `
          <span class="absolute h-10 w-10 animate-pulse rounded-full border-2 border-sky-300/70 bg-sky-400/20"></span>
          <span class="relative h-6 w-6 rounded-full border-[3px] border-white bg-sky-500 shadow-xl shadow-sky-950/70"></span>
        `;
        locationMarkerRef.current = new maplibregl.Marker({
          element: el,
          anchor: 'center',
        })
          .setLngLat(locationCardCoords)
          .addTo(mapRef.current);
      } else {
        locationMarkerRef.current.setLngLat(locationCardCoords);
      }
    } else if (locationMarkerRef.current) {
      locationMarkerRef.current.remove();
      locationMarkerRef.current = null;
    }
  }, [locationCardCoords, mapRef, mapStyle]);
}
