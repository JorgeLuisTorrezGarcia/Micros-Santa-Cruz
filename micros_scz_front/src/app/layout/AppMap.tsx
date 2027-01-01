import { MapComponent } from '../../features/map/MapComponent.tsx';
import { useController, type MapStyleProps } from '../ControllerContext.ts';

export function AppMap({
  mapStyle,
  onMapStyleChange,
}: MapStyleProps) {
  const {
    ui: { activeTab },
    network: { geoJsonData, visibleRouteIds, highlightedRouteId, customDataset, handleHighlightRoute },
    planner: { pointP, searchRadiusMeters, pointA, pointB, routeTarget, activeTrip },
    tracking: { liveLocation, isLiveLocationActive },
    community: { selectedPOI },
    businesses: { businessSearchResults },
    copilot: { handleNavigateToBusiness },
    handleMapClickPoint,
  } = useController();

  return (
    <MapComponent
      geoJsonData={geoJsonData}
      visibleRouteIds={visibleRouteIds}
      highlightedRouteId={highlightedRouteId}
      pointP={pointP}
      pointA={pointA}
      pointB={pointB}
      activeTrip={activeTrip}
      selectedPOI={selectedPOI}
      activeMode={activeTab}
      routeTarget={routeTarget}
      liveLocation={liveLocation}
      isLiveLocationActive={isLiveLocationActive}
      onMapClickPoint={handleMapClickPoint}
      onSelectRoute={handleHighlightRoute}
      searchRadiusMeters={searchRadiusMeters}
      mapStyle={mapStyle}
      onMapStyleChange={onMapStyleChange}
      customDataset={customDataset}
      businessResults={businessSearchResults || []}
      onBusinessDirections={handleNavigateToBusiness}
    />
  );
}
