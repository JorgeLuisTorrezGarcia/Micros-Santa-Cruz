import type { Coordinates } from '../domain/geo.ts';
import { useToast } from '../shared/hooks/useToast.ts';
import { useRouteNetwork } from '../features/transit/useRouteNetwork.ts';
import { useTripPlanner } from '../features/transit/useTripPlanner.ts';
import { useLiveLocation } from '../features/map/useLiveLocation.ts';
import { useGeofence } from '../features/alarms/useGeofence.ts';
import { useMapPicking } from './useMapPicking.ts';
import { useCommunity } from '../features/community/useCommunity.ts';
import { useFavorites } from '../features/transit/useFavorites.ts';
import { useBusinessSearch } from '../features/businesses/useBusinessSearch.ts';
import { useNavigation } from './useNavigation.ts';
import { createCopilotActions } from './copilotActions.ts';

export function useAppController() {
  const { showToast, toastMessage } = useToast();
  const ui = useNavigation();
  const network = useRouteNetwork(showToast, ui.setActiveTab);
  const planner = useTripPlanner({
    activeTab: ui.activeTab,
    setActiveTab: ui.setActiveTab,
    setVisibleRouteIds: network.setVisibleRouteIds,
    setHighlightedRouteId: network.setHighlightedRouteId,
    showToast,
  });
  const picking = useMapPicking({
    setActiveTab: ui.setActiveTab,
    setMobileDrawerHeight: ui.setMobileDrawerHeight,
    cancelLocation: planner.cancelLocation,
    showToast,
  });
  const community = useCommunity(showToast, picking.resetBusinessPick);
  const favorites = useFavorites({
    user: community.user,
    favoriteLines: community.favoriteLines,
    favoriteTrips: community.favoriteTrips,
    setIsAuthModalOpen: community.setIsAuthModalOpen,
    refreshCommunityData: community.refreshCommunityData,
    pointA: planner.pointA,
    pointB: planner.pointB,
    pointAAddress: planner.pointAAddress,
    pointBAddress: planner.pointBAddress,
    activeTrip: planner.activeTrip,
    showToast,
  });
  const businesses = useBusinessSearch(showToast);
  const tracking = useLiveLocation(showToast);
  const alarm = useGeofence({
    pointB: planner.pointB,
    pointBAddress: planner.pointBAddress,
    pointP: planner.pointP,
    showToast,
  });
  const copilot = createCopilotActions({
    network, planner, handleActivateGeofence: alarm.handleActivateGeofence,
    pois: community.pois, setActiveTab: ui.setActiveTab,
    setMobileDrawerHeight: ui.setMobileDrawerHeight,
    liveLocation: tracking.liveLocation,
    showToast,
  });

  const handleMapClickPoint = (coords: Coordinates) => {
    planner.cancelLocation();
    if (!picking.capturePoint(coords)) {
      ui.setLocationCard(null);
      planner.handleMapPoint(coords);
    }
  };

  const handleClearMap = () => {
    planner.clearJourney();
    businesses.clearBusinessSearch();
    community.setSelectedPOI(null);
    showToast('Puntos eliminados del mapa');
  };

  return {
    ui, network, planner, picking, community, favorites, businesses, tracking, alarm, copilot,
    isLoading: network.loadingRoutes || network.loadingFile || planner.planning,
    showToast, toastMessage, handleMapClickPoint, handleClearMap,
  };
}

export type AppController = ReturnType<typeof useAppController>;
