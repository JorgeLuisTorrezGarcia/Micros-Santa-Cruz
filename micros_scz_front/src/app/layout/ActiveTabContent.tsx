import { LinesTab } from '../../features/transit/LinesTab.tsx';
import { NearTab } from '../../features/transit/NearTab.tsx';
import { RoutePlanTab } from '../../features/transit/RoutePlanTab.tsx';
import { PlacesTab } from '../../features/community/PlacesTab.tsx';
import { DatasetTab } from '../../features/transit/DatasetTab.tsx';
import { BusinessTab } from '../../features/businesses/BusinessTab.tsx';
import { useController } from '../ControllerContext.ts';
import { AppCopilot } from './AppCopilot.tsx';

export function ActiveTabContent() {
  const {
    ui: { activeTab, setActiveTab, setSelectedAnimationTrip, handleOpenFeedback },
    network: {
      routes, visibleRouteIds, highlightedRouteId, stats, customDataset,
      handleToggleRouteVisibility, handleShowAllRoutes, handleHideAllRoutes,
      handleHighlightRoute, handleZoomToRoute, handleLoadCustomFile, loadDefaultDataset,
      handleToggleCustomDatasetVisibility, handleChangeCustomDatasetColor,
      handleClearCustomDataset,
    },
    planner: {
      pointP, setPointP, nearResults, searchRadiusMeters, setSearchRadiusMeters, pointA,
      setPointA, pointB, setPointB, pointAAddress, pointBAddress, routeTarget, setRouteTarget,
      trips, activeTrip, handleLocateUser, handleSelectTrip, handleSetPointAs, handleSwapPoints,
      handleApplyFavoriteTrip,
    },
    alarm: { alarmConfig, handleOpenGeofenceForTarget },
    picking: {
      setIsAddPlaceModalOpen, isPickingBusinessCoords, pickedBusinessCoords,
      businessLocationPickKey, handleStartPickBusinessCoords,
    },
    community: {
      pois, favoriteLines, favoriteTrips, selectedPOI, setSelectedPOI, dbConfigured, user,
      setIsAuthModalOpen, handleDeletePlace,
    },
    favorites: {
      matchingTripFavorite, handleToggleFavoriteLine, handleToggleFavoriteTrip,
      handleDeleteFavorite,
    },
    isLoading,
    showToast,
  } = useController();

  switch (activeTab) {
    case 'copilot':
      return <AppCopilot onNavigateToTab={setActiveTab} />;
    case 'lines':
      return (
        <LinesTab
          routes={routes}
          visibleRouteIds={visibleRouteIds}
          highlightedRouteId={highlightedRouteId}
          favoriteLines={favoriteLines}
          onToggleRouteVisibility={handleToggleRouteVisibility}
          onShowAllRoutes={handleShowAllRoutes}
          onHideAllRoutes={handleHideAllRoutes}
          onHighlightRoute={handleHighlightRoute}
          onZoomToRoute={handleZoomToRoute}
          onToggleFavoriteLine={handleToggleFavoriteLine}
          onOpenFeedbackForLine={(label) => handleOpenFeedback('line', label)}
        />
      );
    case 'near':
      return (
        <NearTab
          pointP={pointP}
          nearResults={nearResults}
          searchRadiusMeters={searchRadiusMeters}
          isLoading={isLoading}
          onSetSearchRadius={setSearchRadiusMeters}
          onUseCurrentLocation={handleLocateUser}
          onClearPointP={() => setPointP(null)}
          onHighlightRoute={handleHighlightRoute}
          onSetPointAs={handleSetPointAs}
        />
      );
    case 'route':
      return (
        <RoutePlanTab
          pointA={pointA}
          pointB={pointB}
          pointAAddress={pointAAddress}
          pointBAddress={pointBAddress}
          routeTarget={routeTarget}
          trips={trips}
          activeTrip={activeTrip}
          isLoading={isLoading}
          favoriteTrips={favoriteTrips}
          isCurrentTripFavorited={Boolean(matchingTripFavorite)}
          onSetRouteTarget={setRouteTarget}
          onSwapPoints={handleSwapPoints}
          onUseCurrentLocationForA={handleLocateUser}
          onClearPoint={(target) => target === 'A' ? setPointA(null) : setPointB(null)}
          onSelectTrip={handleSelectTrip}
          onSetGeofenceAlarm={handleOpenGeofenceForTarget}
          isGeofenceActive={alarmConfig.isActive}
          onOpenNavigationAnimation={setSelectedAnimationTrip}
          onToggleFavoriteTrip={handleToggleFavoriteTrip}
          onApplyFavoriteTrip={handleApplyFavoriteTrip}
          onDeleteFavoriteTrip={handleDeleteFavorite}
          onOpenFeedbackForTrip={() =>
            handleOpenFeedback(
              'trip',
              `${pointAAddress || 'Punto A'} -> ${pointBAddress || 'Punto B'}`
            )
          }
        />
      );
    case 'places':
      return (
        <PlacesTab
          pois={pois}
          selectedPOI={selectedPOI}
          user={user}
          dbConfigured={dbConfigured}
          onSelectPOI={setSelectedPOI}
          onSetPointAs={handleSetPointAs}
          onFlyToPOI={setSelectedPOI}
          onSetGeofenceAlarm={handleOpenGeofenceForTarget}
          onOpenAddPlace={() => setIsAddPlaceModalOpen(true)}
          onDeletePlace={handleDeletePlace}
          onOpenFeedbackForPlace={(name) => handleOpenFeedback('place', name)}
        />
      );
    case 'business':
      return (
        <BusinessTab
          key={user?.id ?? 'guest'}
          user={user}
          isPickingCoordinates={isPickingBusinessCoords}
          pickedCoordinates={pickedBusinessCoords}
          pickedLocationKey={businessLocationPickKey}
          onOpenAuth={() => setIsAuthModalOpen(true)}
          onPickCoordinates={handleStartPickBusinessCoords}
          onToast={showToast}
        />
      );
    case 'dataset':
      return (
        <DatasetTab
          stats={stats}
          isLoading={isLoading}
          onLoadCustomFile={handleLoadCustomFile}
          onResetDefaultDataset={loadDefaultDataset}
          customDataset={customDataset}
          onToggleCustomDatasetVisibility={handleToggleCustomDatasetVisibility}
          onChangeCustomDatasetColor={handleChangeCustomDatasetColor}
          onClearCustomDataset={handleClearCustomDataset}
        />
      );
  }
}
