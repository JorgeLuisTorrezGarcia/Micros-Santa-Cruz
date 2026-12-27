import type { POIItem } from '../domain/places.ts';
import type { ShowToast } from '../shared/hooks/useToast.ts';
import type { AppTab } from '../shared/navigation.ts';
import { resolveLocation } from '../features/copilot/resolveLocation.ts';
import type { useGeofence } from '../features/alarms/useGeofence.ts';
import type { useRouteNetwork } from '../features/transit/useRouteNetwork.ts';
import type { useTripPlanner } from '../features/transit/useTripPlanner.ts';

interface ActionOptions {
  network: Pick<ReturnType<typeof useRouteNetwork>, 'routes' | 'setVisibleRouteIds' | 'setHighlightedRouteId'>;
  planner: Pick<ReturnType<typeof useTripPlanner>,
    'setPointA' | 'setPointAAddress' | 'pointB' | 'setPointB' | 'pointBAddress' | 'setPointBAddress' |
    'setPointP' | 'setSearchRadiusMeters'>;
  handleActivateGeofence: ReturnType<typeof useGeofence>['handleActivateGeofence'];
  pois: POIItem[];
  setActiveTab: (tab: AppTab) => void;
  showToast: ShowToast;
}

export function createCopilotActions({
  network, planner, handleActivateGeofence, pois, setActiveTab, showToast,
}: ActionOptions) {
  const { routes, setVisibleRouteIds, setHighlightedRouteId } = network;
  const {
    setPointA, setPointAAddress, pointB, setPointB, pointBAddress, setPointBAddress,
    setPointP, setSearchRadiusMeters,
  } = planner;

  const handleExecutePlanRoute = (originName: string, destName: string) => {
    const origin = resolveLocation(originName, pois);
    const dest = resolveLocation(destName, pois);

    if (origin) {
      setPointA(origin.coords);
      setPointAAddress(origin.label);
    }
    if (dest) {
      setPointB(dest.coords);
      setPointBAddress(dest.label);
    }
    setActiveTab('route');
    showToast(`Copiloto: calculando viaje de "${originName}" a "${destName}"`);
  };

  const handleExecuteNearby = (locationName: string, radiusMeters?: number) => {
    const loc = resolveLocation(locationName, pois);
    if (loc) {
      setPointP(loc.coords);
      if (radiusMeters) setSearchRadiusMeters(radiusMeters);
      setActiveTab('near');
      showToast(`Copiloto: buscando micros cerca de "${locationName}"`);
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
    } else if (pointB) {
      handleActivateGeofence(pointB, pointBAddress || targetName, threshold, true, true);
    } else {
      showToast(`Fija el destino en el mapa para activar la alarma.`);
    }
  };

  const handleExecuteExplorePlaces = (category?: string, query?: string) => {
    setActiveTab('places');
    showToast(`Copiloto: explorando ${category || query || 'lugares'}`);
  };

  return {
    handleExecutePlanRoute, handleExecuteNearby, handleExecuteHighlightLine,
    handleExecuteGeofence, handleExecuteExplorePlaces,
  };
}
