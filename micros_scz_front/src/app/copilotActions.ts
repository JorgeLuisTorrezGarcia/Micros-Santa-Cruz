import type { POIItem } from '../domain/places.ts';
import type { Coordinates } from '../domain/geo.ts';
import type { BusinessLocationItem, BusinessSearchResult } from '../domain/businesses.ts';
import type { ShowToast } from '../shared/hooks/useToast.ts';
import type { AppTab, DrawerHeight } from '../shared/navigation.ts';
import { resolveLocation } from '../features/copilot/resolveLocation.ts';
import type { useGeofence } from '../features/alarms/useGeofence.ts';
import type { useRouteNetwork } from '../features/transit/useRouteNetwork.ts';
import type { useTripPlanner } from '../features/transit/useTripPlanner.ts';

interface ActionOptions {
  network: Pick<ReturnType<typeof useRouteNetwork>, 'routes' | 'setVisibleRouteIds' | 'setHighlightedRouteId'>;
  planner: Pick<ReturnType<typeof useTripPlanner>,
    'setPointA' | 'setPointAAddress' | 'pointB' | 'setPointB' | 'pointBAddress' | 'setPointBAddress' |
    'setPointP' | 'setSearchRadiusMeters' | 'setRouteTarget'>;
  handleActivateGeofence: ReturnType<typeof useGeofence>['handleActivateGeofence'];
  pois: POIItem[];
  setActiveTab: (tab: AppTab) => void;
  setMobileDrawerHeight: (height: DrawerHeight) => void;
  liveLocation: Coordinates | null;
  showToast: ShowToast;
}

export function createCopilotActions({
  network, planner, handleActivateGeofence, pois, setActiveTab, setMobileDrawerHeight,
  liveLocation, showToast,
}: ActionOptions) {
  const { routes, setVisibleRouteIds, setHighlightedRouteId } = network;
  const {
    setPointA, setPointAAddress, pointB, setPointB, pointBAddress, setPointBAddress,
    setPointP, setSearchRadiusMeters, setRouteTarget,
  } = planner;

  const handleExecutePlanRoute = (originName: string, destName: string) => {
    const origin = resolveLocation(originName, pois);
    const dest = resolveLocation(destName, pois);

    setActiveTab('route');
    setPointA(origin?.coords ?? null);
    setPointAAddress(origin?.label ?? '');
    setPointB(dest?.coords ?? null);
    setPointBAddress(dest?.label ?? '');
    if (!origin || !dest) {
      showToast('No reconocí todos los puntos. Confirma el origen y el destino en el mapa.');
      return;
    }
    showToast(`Copiloto: calculando viaje de "${originName}" a "${destName}"`);
  };

  const handleExecuteNearby = (locationName: string, radiusMeters?: number) => {
    const loc = resolveLocation(locationName, pois);
    if (loc) {
      setPointP(loc.coords);
      if (radiusMeters) setSearchRadiusMeters(radiusMeters);
      setActiveTab('near');
      showToast(`Copiloto: buscando micros cerca de "${locationName}"`);
    } else {
      setPointP(null);
      showToast('No reconocí el lugar. Marca el punto en el mapa.');
    }
  };

  const handleExecuteHighlightLine = (lineIdOrNumber: string) => {
    const cleanNum = lineIdOrNumber.replace(/[^0-9a-zA-Z]/g, '').toLowerCase();
    const matched = routes.find(
      (r) =>
        r.id.toLowerCase().includes(cleanNum) ||
        r.label.toLowerCase().includes(cleanNum) ||
        r.label.toLowerCase().includes(lineIdOrNumber.toLowerCase())
    );

    if (matched) {
      setVisibleRouteIds(new Set([matched.id]));
      setHighlightedRouteId(matched.id);
      setActiveTab('lines');
      showToast(`Copiloto: mostrando recorrido de ${matched.label}`);
    } else {
      showToast(`No se encontró la línea "${lineIdOrNumber}" en el sistema.`);
    }
  };

  const handleExecuteGeofence = (targetName: string, thresholdMeters?: number) => {
    const loc = resolveLocation(targetName, pois);
    const threshold = thresholdMeters || 200;
    if (loc) {
      handleActivateGeofence(loc.coords, loc.label, threshold, true, true);
    } else if (pointB && /^(?:mi destino|destino|punto b)$/i.test(targetName?.trim())) {
      handleActivateGeofence(pointB, pointBAddress || targetName, threshold, true, true);
    } else {
      showToast('No activé la alarma. Marca el destino en el mapa y confírmalo con la campana.');
    }
  };

  const handleExecuteExplorePlaces = (category?: string, query?: string) => {
    setActiveTab('places');
    showToast(`Copiloto: explorando ${category || query || 'lugares'}`);
  };

  const handleNavigateToBusiness = (
    business: BusinessSearchResult,
    location: BusinessLocationItem
  ) => {
    const destination: Coordinates = [location.lon, location.lat];
    const destinationName = [
      business.name,
      location.name?.trim() || location.addressDir?.trim(),
    ].filter(Boolean).join(' · ');

    setActiveTab('route');
    setMobileDrawerHeight('half');
    setPointB(destination);
    setPointBAddress(destinationName);
    setRouteTarget('B');

    if (liveLocation) {
      setPointA(liveLocation);
      setPointAAddress('Mi ubicación actual');
      showToast(`Calculando ruta hacia ${business.name}`);
      return;
    }

    if (!navigator.geolocation) {
      setPointA(null);
      setPointAAddress('');
      showToast('Selecciona tu punto A o activa tu ubicación para calcular la ruta.');
      return;
    }

    showToast('Obteniendo tu ubicación para calcular la ruta...');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setPointA([position.coords.longitude, position.coords.latitude]);
        setPointAAddress('Mi ubicación actual');
        showToast(`Calculando ruta hacia ${business.name}`);
      },
      (error) => {
        console.warn('No se pudo obtener la ubicación para navegar:', error);
        setPointA(null);
        setPointAAddress('');
        setRouteTarget('A');
        showToast('Selecciona tu punto A en el mapa para calcular la ruta.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return {
    handleExecutePlanRoute, handleExecuteNearby, handleExecuteHighlightLine,
    handleExecuteGeofence, handleExecuteExplorePlaces, handleNavigateToBusiness,
  };
}
