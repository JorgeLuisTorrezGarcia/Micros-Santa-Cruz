import { useEffect, useState } from 'react';
import type { FavoriteRouteItem } from '../../domain/account.ts';
import type { Coordinates } from '../../domain/geo.ts';
import type { NearResult, TripOption } from '../../domain/transit.ts';
import { useLatestRequest } from '../../shared/hooks/useLatestRequest.ts';
import type { ShowToast } from '../../shared/hooks/useToast.ts';
import type { AppTab } from '../../shared/navigation.ts';
import { routeWorkerService } from '../../workers/worker-client.ts';

interface PlannerOptions {
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  setVisibleRouteIds: (ids: Set<string>) => void;
  setHighlightedRouteId: (id: string | null) => void;
  showToast: ShowToast;
}

export function useTripPlanner({
  activeTab, setActiveTab, setVisibleRouteIds, setHighlightedRouteId, showToast,
}: PlannerOptions) {
  // Near mode state
  const [pointP, setPointP] = useState<Coordinates | null>(null);
  const [nearResults, setNearResults] = useState<NearResult[]>([]);
  const [searchRadiusMeters, setSearchRadiusMeters] = useState<number>(500);

  // Route Planning mode state
  const [pointA, setPointA] = useState<Coordinates | null>(null);
  const [pointB, setPointB] = useState<Coordinates | null>(null);
  const [pointAAddress, setPointAAddress] = useState<string>('');
  const [pointBAddress, setPointBAddress] = useState<string>('');
  const [routeTarget, setRouteTarget] = useState<'A' | 'B'>('A');
  const [trips, setTrips] = useState<TripOption[]>([]);
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);
  const activeTrip = trips.find(trip => trip.id === selectedTripId) ?? trips[0] ?? null;

  const [planning, setPlanning] = useState(false);

  const [startLocation, cancelLocation] = useLatestRequest();

  // Run Near Query whenever pointP or searchRadiusMeters changes
  useEffect(() => {
    setNearResults([]);
    if (!pointP) return;
    setHighlightedRouteId(null);
    setVisibleRouteIds(new Set());

    let isSubscribed = true;
    routeWorkerService
      .queryNear(pointP, searchRadiusMeters)
      .then((results) => {
        if (isSubscribed) {
          setNearResults(results);
          // Auto-visible nearest routes
          setVisibleRouteIds(new Set(results.map(result => result.routeId)));
        }
      })
      .catch((err) => {
        console.error('Error al buscar líneas cercanas:', err);
        if (isSubscribed) {
          showToast('No pudimos buscar las líneas cercanas. Inténtalo nuevamente.');
        }
      });

    return () => {
      isSubscribed = false;
    };
  }, [pointP, searchRadiusMeters, showToast]);

  // Run Route Planning whenever pointA, pointB, or params change
  useEffect(() => {
    if (!pointA || !pointB) {
      setPlanning(false);
      setTrips([]);
      setSelectedTripId(null);
      return;
    }

    let isSubscribed = true;
    setTrips([]);
    setSelectedTripId(null);
    setPlanning(true);

    routeWorkerService
      .queryPlan({
        pointA,
        pointB,
        searchRadiusMeters: 350,
        maxTransferMeters: 180,
        enforceDirection: true,
      })
      .then((calculatedTrips) => {
        if (isSubscribed) {
          setTrips(calculatedTrips);
          if (calculatedTrips.length > 0) {
            // Hide full bus routes so only the calculated trip path + line name is shown
            setVisibleRouteIds(new Set());
            setHighlightedRouteId(null);
          }
        }
      })
      .catch((err) => {
        console.error('Error al calcular las rutas:', err);
        if (isSubscribed) {
          showToast('No pudimos calcular las rutas. Inténtalo nuevamente.');
        }
      })
      .finally(() => {
        if (isSubscribed) setPlanning(false);
      });

    return () => {
      isSubscribed = false;
    };
  }, [pointA, pointB, showToast]);

  const handleMapPoint = (coords: Coordinates) => {
    if (activeTab === 'near') {
      setPointP(coords);
      showToast('Punto de consulta fijado');
    } else if (activeTab === 'route') {
      if (routeTarget === 'A') {
        setPointA(coords);
        setPointAAddress('');
        setRouteTarget('B');
        showToast('Punto A fijado. Ahora toca tu destino B');
      } else {
        setPointB(coords);
        setPointBAddress('');
        showToast('Punto B fijado. Calculando rutas...');
      }
    } else {
      // In other modes, click sets point P and switches to near mode for convenience
      setPointP(coords);
      setActiveTab('near');
      showToast('Punto seleccionado para consulta cercana');
    }
  };

  useEffect(() => cancelLocation, [activeTab, routeTarget, pointA, pointB, pointP, cancelLocation]);

  // GPS Locate User
  const handleLocateUser = () => {
    if (!navigator.geolocation) {
      showToast('Este dispositivo no permite compartir tu ubicación. Puedes fijar el punto en el mapa.');
      return;
    }

    const signal = startLocation();
    showToast('Buscando señal GPS...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (signal.aborted) return;
        const coords: Coordinates = [pos.coords.longitude, pos.coords.latitude];
        if (activeTab === 'route') {
          if (routeTarget === 'A') {
            setPointA(coords);
            setPointAAddress('Mi ubicación actual');
            setRouteTarget('B');
            showToast('Punto A fijado con tu GPS');
          } else {
            setPointB(coords);
            setPointBAddress('Mi ubicación actual');
            showToast('Punto B fijado con tu GPS');
          }
        } else {
          setPointP(coords);
          setActiveTab('near');
          showToast('Ubicación GPS establecida');
        }
      },
      (err) => {
        if (signal.aborted) return;
        console.warn('Geolocation error:', err);
        showToast('No pudimos obtener tu ubicación. Revisa los permisos o fija el punto en el mapa.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSelectTrip = (trip: TripOption) => {
    setSelectedTripId(trip.id);
    setVisibleRouteIds(new Set());
    setHighlightedRouteId(null);
  };

  const clearJourney = () => {
    if (pointP) setVisibleRouteIds(new Set());
    cancelLocation();
    setPointA(null);
    setPointB(null);
    setPointP(null);
    setPointAAddress('');
    setPointBAddress('');
    setTrips([]);
    setSelectedTripId(null);
    setHighlightedRouteId(null);
  };

  const handleSwapPoints = () => {
    const tempCoords = pointA;
    const tempAddr = pointAAddress;
    setPointA(pointB);
    setPointAAddress(pointBAddress);
    setPointB(tempCoords);
    setPointBAddress(tempAddr);
    showToast('Origen y Destino invertidos');
  };

  const handleSetPointAs = (type: 'A' | 'B', coords: Coordinates, name?: string) => {
    if (type === 'A') {
      setPointA(coords);
      setPointAAddress(name || '');
      setRouteTarget('B');
    } else {
      setPointB(coords);
      setPointBAddress(name || '');
    }
    setActiveTab('route');
    showToast(`Punto ${type} establecido: ${name || 'Coordenadas'}`);
  };

  const handleApplyFavoriteTrip = (fav: FavoriteRouteItem) => {
    if (
      fav.originLon == null ||
      fav.originLat == null ||
      fav.destLon == null ||
      fav.destLat == null
    ) {
      return;
    }
    setPointA([fav.originLon, fav.originLat]);
    setPointAAddress(fav.originName || 'Origen guardado');
    setPointB([fav.destLon, fav.destLat]);
    setPointBAddress(fav.destName || 'Destino guardado');
    setActiveTab('route');
    showToast(`Cargando viaje favorito: ${fav.title}`);
  };

  return {
    pointP, setPointP, nearResults, searchRadiusMeters, setSearchRadiusMeters, pointA, setPointA,
    pointB, setPointB, pointAAddress, setPointAAddress, pointBAddress, setPointBAddress,
    routeTarget, setRouteTarget, trips, activeTrip, planning, handleMapPoint, handleLocateUser,
    cancelLocation, handleSelectTrip, handleSetPointAs, handleSwapPoints, handleApplyFavoriteTrip,
    clearJourney,
  };
}
