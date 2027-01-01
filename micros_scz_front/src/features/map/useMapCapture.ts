import { useEffect } from 'react';
import type { MapComponentProps, MapMarkerOptions, MapTrackingRefs } from './map-types.ts';

export function useMapCapture({
  mapRef, mapLoaded, onRegisterCaptureMap, markerARef, markerBRef, markerPRef,
  markerPOIRef, markerUserLocationRef, locationMarkerRef, businessMarkersRef,
}: MapTrackingRefs & Pick<MapComponentProps, 'onRegisterCaptureMap'> &
  Pick<MapMarkerOptions, 'markerARef' | 'markerBRef' | 'markerPRef' | 'markerPOIRef'>) {
  // Expose clean map capture without pins
  useEffect(() => {
    if (!onRegisterCaptureMap) return;
    let isActive = true;
    const pendingFrames = new Map<number, () => void>();
    const pendingTimeouts = new Map<number, () => void>();

    const waitForFrame = () =>
      new Promise<void>((resolve) => {
        let frameId = 0;
        const complete = () => {
          pendingFrames.delete(frameId);
          resolve();
        };
        frameId = requestAnimationFrame(complete);
        pendingFrames.set(frameId, complete);
      });

    const waitForPaint = () =>
      new Promise<void>((resolve) => {
        let timeoutId = 0;
        const complete = () => {
          pendingTimeouts.delete(timeoutId);
          resolve();
        };
        timeoutId = window.setTimeout(complete, 60);
        pendingTimeouts.set(timeoutId, complete);
      });

    const captureMap = async (options?: { hidePins?: boolean }): Promise<string> => {
      if (!mapRef.current) return '';
      const map = mapRef.current;

      const markersToHide: HTMLElement[] = [];
      if (options?.hidePins !== false) {
        if (markerARef.current?.getElement()) markersToHide.push(markerARef.current.getElement());
        if (markerBRef.current?.getElement()) markersToHide.push(markerBRef.current.getElement());
        if (markerPRef.current?.getElement()) markersToHide.push(markerPRef.current.getElement());
        if (markerPOIRef.current?.getElement()) markersToHide.push(markerPOIRef.current.getElement());
        businessMarkersRef.current.forEach((marker) => {
          const element = marker.getElement();
          if (element) markersToHide.push(element);
        });
        if (markerUserLocationRef.current?.getElement()) {
          markersToHide.push(markerUserLocationRef.current.getElement());
        }
        if (locationMarkerRef.current?.getElement()) {
          markersToHide.push(locationMarkerRef.current.getElement());
        }
      }


      markersToHide.forEach((el) => {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
      });

      try {
        map.triggerRepaint();
        await waitForFrame();
        if (!isActive) return '';
        await waitForPaint();
        if (!isActive) return '';

        const canvas = map.getCanvas();
        return canvas.toDataURL('image/png');
      } finally {
        markersToHide.forEach((el) => {
          el.style.opacity = '';
          el.style.pointerEvents = '';
        });
      }
    };

    onRegisterCaptureMap(captureMap);

    return () => {
      isActive = false;
      pendingFrames.forEach((complete, frameId) => {
        cancelAnimationFrame(frameId);
        complete();
      });
      pendingTimeouts.forEach((complete, timeoutId) => {
        window.clearTimeout(timeoutId);
        complete();
      });
    };
  }, [onRegisterCaptureMap, mapLoaded]);
}
