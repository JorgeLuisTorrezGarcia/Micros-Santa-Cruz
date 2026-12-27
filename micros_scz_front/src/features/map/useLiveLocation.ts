import { useEffect, useRef, useState } from 'react';
import type { Coordinates } from '../../domain/geo.ts';
import type { ShowToast } from '../../shared/hooks/useToast.ts';

export function useLiveLocation(showToast: ShowToast) {
  const liveLocationWatchIdRef = useRef<number | null>(null);
  const liveLocationSessionRef = useRef(0);
  const [liveLocation, setLiveLocation] = useState<Coordinates | null>(null);
  const [isLiveLocationActive, setIsLiveLocationActive] = useState(false);

  const handleToggleLiveLocation = () => {
    if (isLiveLocationActive) {
      liveLocationSessionRef.current += 1;
      if (
        liveLocationWatchIdRef.current !== null &&
        typeof navigator !== 'undefined' &&
        navigator.geolocation
      ) {
        navigator.geolocation.clearWatch(liveLocationWatchIdRef.current);
        liveLocationWatchIdRef.current = null;
      }
      setIsLiveLocationActive(false);
      setLiveLocation(null);
      showToast('Seguimiento de ubicación detenido');
      return;
    }

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      showToast('Este dispositivo no permite compartir tu ubicación.');
      return;
    }
    if (typeof window !== 'undefined' && !window.isSecureContext) {
      showToast('Para usar tu ubicación, abre la aplicación mediante una conexión segura.');
      return;
    }

    const sessionId = liveLocationSessionRef.current + 1;
    liveLocationSessionRef.current = sessionId;
    setLiveLocation(null);
    setIsLiveLocationActive(true);
    showToast('Solicitando acceso a tu ubicación...');

    let hasReportedTemporaryIssue = false;
    let hasAnnouncedLocation = false;
    let watchId: number;
    try {
      watchId = navigator.geolocation.watchPosition(
        (position) => {
          if (liveLocationSessionRef.current !== sessionId) return;
          setLiveLocation([position.coords.longitude, position.coords.latitude]);
          if (!hasAnnouncedLocation) {
            showToast('Ubicación activa. Tus coordenadas no se guardan en la app.');
            hasAnnouncedLocation = true;
          }
        },
        (error) => {
          if (liveLocationSessionRef.current !== sessionId) return;
          console.warn('Live location error:', error);

          if (error.code === GeolocationPositionError.PERMISSION_DENIED) {
            liveLocationSessionRef.current += 1;
            if (liveLocationWatchIdRef.current !== null) {
              navigator.geolocation.clearWatch(liveLocationWatchIdRef.current);
              liveLocationWatchIdRef.current = null;
            }
            setIsLiveLocationActive(false);
            setLiveLocation(null);
            showToast('No se concedió el permiso de ubicación. Puedes activarlo en los ajustes del navegador.');
            return;
          }

          if (!hasReportedTemporaryIssue) {
            showToast('La señal GPS no está disponible por el momento. Seguiremos intentando obtener tu ubicación.');
            hasReportedTemporaryIssue = true;
          }
        },
        {
          enableHighAccuracy: true,
          maximumAge: 3000,
          timeout: 10000,
        }
      );
    } catch (error: unknown) {
      liveLocationSessionRef.current += 1;
      console.error('Could not start live geolocation tracking:', error);
      setIsLiveLocationActive(false);
      setLiveLocation(null);
      showToast('No pudimos iniciar la ubicación. Revisa los permisos del navegador e inténtalo nuevamente.');
      return;
    }

    liveLocationWatchIdRef.current = watchId;
  };

  useEffect(() => {
    return () => {
      liveLocationSessionRef.current += 1;
      if (
        liveLocationWatchIdRef.current !== null &&
        typeof navigator !== 'undefined' &&
        navigator.geolocation
      ) {
        navigator.geolocation.clearWatch(liveLocationWatchIdRef.current);
        liveLocationWatchIdRef.current = null;
      }
    };
  }, []);

  return {
    liveLocation, isLiveLocationActive, handleToggleLiveLocation,
  };
}
