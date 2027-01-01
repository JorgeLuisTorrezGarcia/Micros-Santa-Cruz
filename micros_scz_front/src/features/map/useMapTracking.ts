import type { BusinessSearchResult } from '../../domain/businesses.ts';
import { useEffect, useRef } from 'react';
import * as maplibregl from 'maplibre-gl';
import type { MapComponentProps, MapTrackingRefs } from './map-types.ts';

export function useMapTracking({
  mapRef, mapLoaded, liveLocation, isLiveLocationActive, businessResults,
  onBusinessDirections, businessMarkersRef, markerUserLocationRef,
}: MapTrackingRefs & Pick<MapComponentProps, 'liveLocation' | 'isLiveLocationActive'> & {
  businessResults: BusinessSearchResult[];
  onBusinessDirections?: MapComponentProps['onBusinessDirections'];
}) {
  const hasCenteredLiveLocationRef = useRef(false);
  useEffect(() => {
    businessMarkersRef.current.forEach((marker) => marker.remove());
    businessMarkersRef.current = [];
    if (!mapLoaded || !mapRef.current || businessResults.length === 0) return;

    const map = mapRef.current;
    const bounds = new maplibregl.LngLatBounds();
    let markerCount = 0;
    for (const business of businessResults) {
      for (const location of business.locations) {
        const element = document.createElement('button');
        element.type = 'button';
        element.className =
          'flex h-9 max-w-48 items-center gap-1.5 rounded-full border-2 border-white bg-emerald-700 px-2.5 text-left text-[11px] font-bold text-white shadow-xl shadow-emerald-950/50 transition hover:scale-105';
        element.title = `${business.name}${location.name ? ` · ${location.name}` : ''}`;
        element.setAttribute('aria-label', `Negocio en el mapa: ${business.name}`);
        element.textContent = business.name;
        const marker = new maplibregl.Marker({
          element,
          anchor: 'bottom',
        })
          .setLngLat([location.lon, location.lat])
          .addTo(map);
        const popup = document.createElement('div');
        popup.className = 'min-w-48 space-y-2 rounded-xl bg-slate-950 p-3 text-slate-100';
        const title = document.createElement('p');
        title.className = 'text-xs font-bold';
        title.textContent = business.name;
        popup.append(title);

        const mapPopup = new maplibregl.Popup({
          closeButton: false,
          closeOnClick: true,
          offset: 12,
          className: 'simu-business-popup',
        }).setDOMContent(popup);

        const actions = document.createElement('div');
        actions.className = 'flex gap-2';
        const directions = document.createElement('button');
        directions.type = 'button';
        directions.className =
          'min-h-9 flex-1 rounded-lg border border-emerald-400/30 bg-emerald-600 px-2 text-[11px] font-bold text-white';
        directions.textContent = 'Cómo llegar';
        directions.addEventListener('click', () => {
          onBusinessDirections?.(business, location);
          mapPopup.remove();
        });
        actions.append(directions);

        if (business.websiteUrl) {
          const website = document.createElement('a');
          website.href = business.websiteUrl;
          website.target = '_blank';
          website.rel = 'noopener noreferrer';
          website.className =
            'min-h-9 flex-1 flex items-center justify-center rounded-lg border border-sky-400/25 bg-sky-600/15 px-2 text-[11px] font-bold text-sky-200';
          website.textContent = 'Sitio web';
          actions.append(website);
        }
        popup.append(actions);
        marker.setPopup(mapPopup);
        businessMarkersRef.current.push(marker);
        bounds.extend([location.lon, location.lat]);
        markerCount += 1;
      }
    }

    if (markerCount === 1) {
      map.flyTo({ center: bounds.getCenter(), zoom: 15, duration: 700 });
    } else if (markerCount > 1) {
      map.fitBounds(bounds, { padding: 72, maxZoom: 15, duration: 700 });
    }

    return () => {
      businessMarkersRef.current.forEach((marker) => marker.remove());
      businessMarkersRef.current = [];
    };
  }, [businessResults, mapLoaded, onBusinessDirections]);

  useEffect(() => {
    if (!mapLoaded || !mapRef.current) {
      markerUserLocationRef.current?.remove();
      markerUserLocationRef.current = null;
      return;
    }

    if (!liveLocation) {
      markerUserLocationRef.current?.remove();
      markerUserLocationRef.current = null;
      return;
    }

    if (!markerUserLocationRef.current) {
      const element = document.createElement('div');
      element.className = 'relative flex h-8 w-8 items-center justify-center';
      element.setAttribute('role', 'img');
      element.setAttribute('aria-label', 'Tu ubicación actual');
      element.innerHTML = `
        <span class="absolute h-7 w-7 rounded-full border border-sky-300/60 bg-sky-400/20"></span>
        <span class="relative h-4 w-4 rounded-full border-[3px] border-white bg-sky-500 shadow-lg shadow-sky-950/60"></span>
      `;
      markerUserLocationRef.current = new maplibregl.Marker({
        element,
        anchor: 'center',
      })
        .setLngLat(liveLocation)
        .addTo(mapRef.current);
    } else {
      markerUserLocationRef.current.setLngLat(liveLocation);
    }
  }, [liveLocation, mapLoaded]);

  useEffect(() => {
    if (!isLiveLocationActive) {
      hasCenteredLiveLocationRef.current = false;
      return;
    }
    if (
      !liveLocation ||
      !mapLoaded ||
      !mapRef.current ||
      hasCenteredLiveLocationRef.current
    ) {
      return;
    }

    mapRef.current.easeTo({ center: liveLocation, duration: 700 });
    hasCenteredLiveLocationRef.current = true;
  }, [isLiveLocationActive, liveLocation, mapLoaded]);
}
