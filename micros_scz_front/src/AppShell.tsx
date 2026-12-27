import React, { useEffect, useRef, useState } from 'react';
import { MapComponent } from './components/MapComponent.tsx';
import { LinesTab } from './components/LinesTab.tsx';
import { NearTab } from './components/NearTab.tsx';
import { RoutePlanTab } from './components/RoutePlanTab.tsx';
import { PlacesTab } from './components/PlacesTab.tsx';
import { DatasetTab } from './components/DatasetTab.tsx';
import { FloatingActions } from './components/FloatingActions.tsx';
import { InfoModal } from './components/InfoModal.tsx';
import { GeofenceModal } from './components/GeofenceModal.tsx';
import { GeofenceTriggerModal } from './components/GeofenceTriggerModal.tsx';
import { GeofenceActiveBanner } from './components/GeofenceActiveBanner.tsx';
import { CopilotTab } from './components/CopilotTab.tsx';
import { NavigationAnimationModal } from './components/NavigationAnimationModal.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { FeedbackModal } from './components/FeedbackModal.tsx';
import { TransportComplaintModal } from './components/TransportComplaintModal.tsx';
import { ModerationModal } from './components/ModerationModal.tsx';
import { AddPlaceModal } from './components/AddPlaceModal.tsx';
import { BusinessTab } from './components/BusinessTab.tsx';
import { CopilotChatProvider } from './components/CopilotChatContext.tsx';
import {
  Bus,
  MapPin,
  Route as RouteIcon,
  Radar,
  Store,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  User,
  ShieldCheck,
  MessageSquarePlus,
  Siren,
  Menu,
  CircleHelp,
  X,
} from 'lucide-react';
import { useAppController } from './useAppController.ts';
import { type MapStyleKey } from './utils/map-styles.ts';

type AppController = ReturnType<typeof useAppController>;
type AppShellProps = { controller: AppController };
type AppNavigationProps = AppShellProps & { tabsConfig: typeof tabsConfig };
type MapStyleProps = {
  mapStyle: MapStyleKey;
  onMapStyleChange: (style: MapStyleKey) => void;
};

const SimuNavidenoIcon = ({ className }: { className?: string }) => (
  <img src="/assets/simu_navideño.svg" alt="" className={className} />
);

const tabsConfig = [
    { id: 'copilot', label: 'SIMU', icon: SimuNavidenoIcon },
    { id: 'lines', label: 'Líneas', icon: Bus },
    { id: 'near', label: 'Cerca', icon: Radar },
    { id: 'route', label: 'Navegación', icon: RouteIcon },
    { id: 'places', label: 'Lugares', icon: MapPin },
    { id: 'business', label: 'Mi negocio', icon: Store },
  ] as const;

function MobileHeaderMenu({ controller }: AppShellProps) {
  const { user, setIsAuthModalOpen, setActiveTab, setMobileDrawerHeight, setIsModerationOpen,
    handleOpenTransportComplaint, handleOpenFeedback, setIsHelpOpen } = controller;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const desktop = window.matchMedia('(min-width: 48rem)');
    const closeOnDesktop = () => {
      if (desktop.matches) dialogRef.current?.close();
    };
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, [isOpen]);

  const actions = [
    {
      id: 'auth',
      label: user ? user.displayName : 'Iniciar sesión',
      icon: user?.avatarUrl
        ? <img src={user.avatarUrl} alt="" className="size-6 rounded-full object-cover" />
        : <User className="size-5" />,
      onSelect: () => setIsAuthModalOpen(true),
    },
    {
      id: 'business',
      label: 'Mi negocio',
      icon: <Store className="size-5" />,
      onSelect: () => {
        setActiveTab('business');
        setMobileDrawerHeight('half');
      },
    },
    ...(user?.role === 'admin' ? [{
      id: 'moderation',
      label: 'Moderación',
      icon: <ShieldCheck className="size-5" />,
      onSelect: () => setIsModerationOpen(true),
    }] : []),
    {
      id: 'transport-complaint',
      label: 'Denunciar un incidente',
      icon: <Siren className="size-5 text-amber-300" />,
      onSelect: handleOpenTransportComplaint,
    },
    {
      id: 'feedback',
      label: 'Enviar comentarios',
      icon: <MessageSquarePlus className="size-5" />,
      onSelect: () => handleOpenFeedback('app', ''),
    },
    {
      id: 'help',
      label: 'Guía y ayuda',
      icon: <CircleHelp className="size-5" />,
      onSelect: () => setIsHelpOpen(true),
    },
  ];

  return (
    <div className="flex-none md:hidden">
      <button
        type="button"
        data-testid="header-menu-mobile"
        aria-haspopup="dialog"
        aria-controls="mobile-header-menu"
        aria-expanded={isOpen}
        onClick={() => {
          dialogRef.current?.showModal();
          setIsOpen(true);
        }}
        className="flex h-11 items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-3 text-sm font-semibold text-slate-100 active:bg-slate-700 focus-visible:outline-emerald-400"
      >
        <Menu aria-hidden="true" className="size-5 text-emerald-400" />
        Menú
      </button>
      <dialog
        ref={dialogRef}
        id="mobile-header-menu"
        aria-labelledby="mobile-header-menu-title"
        onClose={() => setIsOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        className="fixed inset-auto top-[calc(env(safe-area-inset-top)+0.375rem)] right-3 m-0 max-h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-0.75rem)] w-[min(20rem,calc(100vw-1.5rem))] max-w-none overflow-y-auto overscroll-contain rounded-2xl border border-slate-700 bg-slate-900 p-0 text-slate-100 shadow-2xl backdrop:bg-slate-950/55"
      >
        <div>
          <div className="sticky top-0 flex items-center justify-between border-b border-slate-800 bg-slate-900 py-1 pr-1.5 pl-5">
            <h2 id="mobile-header-menu-title" className="font-bold">Menú</h2>
            <button
              type="button"
              aria-label="Cerrar menú"
              onClick={() => dialogRef.current?.close()}
              className="grid size-11 place-items-center rounded-xl text-slate-300 active:bg-slate-800 focus-visible:outline-emerald-400"
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          </div>
          <div className="p-2">
            {actions.map(({ id, label, icon, onSelect }) => (
              <button
                key={id}
                type="button"
                data-testid={`${id}-button-mobile`}
                onClick={() => {
                  dialogRef.current?.close();
                  onSelect();
                }}
                className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-semibold hover:bg-slate-800 active:bg-slate-700 focus-visible:outline-emerald-400"
              >
                <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center text-emerald-400">{icon}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{label}</span>
                  {id === 'auth' && (
                    <span className="block text-xs font-medium text-slate-400">{user ? 'Mi cuenta' : 'Con Google'}</span>
                  )}
                </span>
                <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-slate-500" />
              </button>
            ))}
          </div>
        </div>
      </dialog>
    </div>
  );
}

function AppHeader({ controller, tabsConfig }: AppNavigationProps) {
  const { stats, activeTab, setActiveTab, isSidebarCollapsed, setIsSidebarCollapsed, isLoading, user, setIsModerationOpen, handleOpenFeedback, handleOpenTransportComplaint, setIsAuthModalOpen, setIsHelpOpen } = controller;
  return (
    <>
      {/* Top Navbar */}
      <header className="relative z-30 flex flex-none flex-row items-center justify-between bg-slate-900/95 px-3 pt-[env(safe-area-inset-top)] shadow-md backdrop-blur-md border-b border-slate-800 select-none md:h-14 md:px-4 md:pt-0">
        <div className="flex h-14 min-w-0 flex-1 items-center gap-2 md:flex-none md:gap-3">
          <div
            role="img"
            aria-label="SIMU"
            title="SIMU"
            className="w-8 h-8 flex items-center justify-center"
          >
            <SimuNavidenoIcon className="w-6 h-6" />
          </div>
          <span className="flex min-w-0 items-center gap-2 pr-2 md:hidden">
            <span aria-hidden="true" className="font-bold tracking-tight text-white">SIMU</span>
            <span className="truncate text-xs font-medium text-slate-300">Santa Cruz</span>
          </span>
          <div className="hidden min-w-0 md:block">
            <div className="flex items-center gap-2">
              <h1 className="truncate font-bold text-xs sm:text-base text-white tracking-tight">
                SIMU
              </h1>
              <span className="hidden sm:inline-flex text-[10px] px-1.5 py-0.5 rounded font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                SCZ 🇧🇴
              </span>
            </div>
            <p className="text-[10px] text-slate-400 hidden sm:block">
              {stats
                ? `${stats.routeCount} rutas listas para consultar`
                : 'Cargando rutas...'}
            </p>
          </div>
        </div>

        {/* Desktop Navigation Tabs */}
        <div className="hidden md:flex items-center gap-1 bg-slate-800/80 p-1 rounded-xl border border-slate-700/80">
          {tabsConfig.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                data-testid={`desktop-tab-${tab.id}`}
                aria-label={`Pestaña ${tab.label}`}
                onClick={() => {
                  setActiveTab(tab.id);
                  if (isSidebarCollapsed) setIsSidebarCollapsed(false);
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Right Header Status & Account */}
        <div className="hidden md:flex items-center gap-1.5 sm:gap-2">
          {isLoading && (
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-950/80 border border-emerald-700/60 text-emerald-300 text-xs animate-pulse">
              <SimuNavidenoIcon className="w-3.5 h-3.5" />
              <span>Procesando...</span>
            </div>
          )}

          {user?.role === 'admin' && (
            <button
              type="button"
              onClick={() => setIsModerationOpen(true)}
              data-testid="moderation-button"
              className="px-2.5 py-1.5 rounded-xl bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300 border border-emerald-700/70 text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer"
              title="Moderación comunitaria"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Moderar</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleOpenTransportComplaint}
            data-testid="transport-complaint-button"
            className="p-2 sm:px-2.5 sm:py-1.5 rounded-xl bg-amber-950/70 hover:bg-amber-900 text-amber-100 border border-amber-800/70 text-xs font-medium transition flex items-center gap-1.5 cursor-pointer"
            title="Registrar una denuncia de transporte"
            aria-label="Denunciar un incidente"
          >
            <Siren className="w-3.5 h-3.5 text-amber-300" />
            <span className="hidden sm:inline">Denunciar</span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenFeedback('app', '')}
            data-testid="feedback-button"
            className="p-2 sm:px-2.5 sm:py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium transition flex items-center gap-1.5 cursor-pointer"
            title="Enviar feedback o reportar ruta"
            aria-label="Enviar feedback"
          >
            <MessageSquarePlus className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden lg:inline">Feedback</span>
          </button>

          <button
            type="button"
            onClick={() => setIsAuthModalOpen(true)}
            data-testid="auth-button"
            className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium transition flex items-center gap-1.5 cursor-pointer"
            title={user ? `Cuenta: ${user.displayName}` : 'Iniciar sesión con Google'}
          >
            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.displayName}
                className="w-4 h-4 rounded-full object-cover"
              />
            ) : (
              <User className="w-3.5 h-3.5 text-emerald-400" />
            )}
            <span className="hidden sm:inline max-w-[100px] truncate">
              {user ? user.displayName.split(' ')[0] : 'Ingresar'}
            </span>
          </button>

          <button
            onClick={() => setIsHelpOpen(true)}
            className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium transition flex items-center gap-1.5 cursor-pointer"
            title="Guía y Ayuda"
          >
            <span className="hidden sm:inline">Guía</span>
            <span className="text-[10px] bg-slate-700 px-1.5 py-0.2 rounded-md">?</span>
          </button>
        </div>

        <MobileHeaderMenu controller={controller} />
      </header>
    </>
  );
}

function AppMap({
  controller,
  mapStyle,
  onMapStyleChange,
}: AppShellProps & MapStyleProps) {
  const { geoJsonData, visibleRouteIds, highlightedRouteId, pointP, pointA, pointB, activeTrip, selectedPOI, pois, activeTab, routeTarget, liveLocation, isLiveLocationActive, handleMapClickPoint, handleHighlightRoute, setSelectedPOI, searchRadiusMeters, customDataset, businessSearchResults } = controller;
  return (
    <>
        {/* Full-screen MapLibre GL instance */}
        <MapComponent
          geoJsonData={geoJsonData}
          visibleRouteIds={visibleRouteIds}
          highlightedRouteId={highlightedRouteId}
          pointP={pointP}
          pointA={pointA}
          pointB={pointB}
          activeTrip={activeTrip}
          selectedPOI={selectedPOI}
          allPOIs={pois}
          activeMode={activeTab}
          routeTarget={routeTarget}
          liveLocation={liveLocation}
          isLiveLocationActive={isLiveLocationActive}
          onMapClickPoint={handleMapClickPoint}
          onSelectRoute={handleHighlightRoute}
          onSelectPOI={setSelectedPOI}
          searchRadiusMeters={searchRadiusMeters}
          mapStyle={mapStyle}
          onMapStyleChange={onMapStyleChange}
          customDataset={customDataset}
          businessResults={businessSearchResults || []}
        />
    </>
  );
}

function getSidebarStatusLabel(controller: AppController) {
  const { activeTab, routes, pointP, nearResults, pointA, pointB, trips, pois } = controller;
  const labels = {
    copilot: 'Asistente de rutas',
    lines: `${routes.length} líneas`,
    near: pointP ? `${nearResults.length} cercanas` : 'Sin punto',
    route: pointA && pointB ? `${trips.length} rutas` : 'A → B',
    places: `${pois.length} lugares`,
    dataset: 'Datos del mapa',
    business: 'Mi negocio',
  };
  return labels[activeTab];
}

function renderDesktopSidebarContent(controller: AppController): React.ReactNode {
  const {
    activeTab, routes, pois, visibleRouteIds, highlightedRouteId, favoriteLines,
    pointP, nearResults, searchRadiusMeters, isLoading, pointA, pointB,
    pointAAddress, pointBAddress, routeTarget, trips, activeTrip, favoriteTrips,
    matchingTripFavorite, alarmConfig, selectedPOI, user, dbConfigured, stats,
    customDataset, handleExecutePlanRoute, handleExecuteNearby,
    handleExecuteHighlightLine, handleExecuteGeofence, handleExecuteExplorePlaces,
    handleToggleRouteVisibility, handleShowAllRoutes, handleHideAllRoutes,
    handleHighlightRoute, handleZoomToRoute, handleToggleFavoriteLine,
    handleOpenFeedback, setSearchRadiusMeters, handleLocateUser, setPointP,
    handleSetPointAs, setRouteTarget, handleSwapPoints, setPointA, setPointB,
    handleSelectTrip, handleOpenGeofenceForTarget, handleOpenNavigationAnimation,
    handleToggleFavoriteTrip, handleApplyFavoriteTrip, handleDeleteFavorite,
    setSelectedPOI, setIsAddPlaceModalOpen, handleDeletePlace, handleLoadCustomFile,
    loadDefaultDataset, handleToggleCustomDatasetVisibility,
    handleChangeCustomDatasetColor, handleClearCustomDataset,
    user: currentUser, setIsAuthModalOpen, pickedBusinessCoords,
    businessLocationPickIndex, handleStartPickBusinessCoords, showToast,
    businessSearchResults, handleSearchBusinesses,
  } = controller;

  switch (activeTab) {
    case 'copilot':
      return (
        <CopilotTab
          pois={pois}
          routes={routes}
          onExecutePlanRoute={handleExecutePlanRoute}
          onExecuteNearby={handleExecuteNearby}
          onExecuteHighlightLine={handleExecuteHighlightLine}
          onExecuteGeofence={handleExecuteGeofence}
          onExecuteExplorePlaces={handleExecuteExplorePlaces}
          onExecuteBusinessSearch={handleSearchBusinesses}
          businessSearchResults={businessSearchResults}
          onNavigateToTab={controller.setActiveTab}
        />
      );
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
          onOpenNavigationAnimation={handleOpenNavigationAnimation}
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
          user={currentUser}
          pickedCoordinates={pickedBusinessCoords}
          pickedLocationIndex={businessLocationPickIndex}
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

function AppDesktopSidebar({ controller, tabsConfig }: AppNavigationProps) {
  const { isSidebarCollapsed, setIsSidebarCollapsed, activeTab } = controller;
  return (
    <>
        {/* Desktop Left Floating Sidebar */}
        <div
          className={`hidden md:flex flex-col absolute top-3 left-3 bottom-3 z-20 w-96 lg:w-[26rem] bg-slate-900/92 backdrop-blur-xl border border-slate-700/70 rounded-2xl shadow-2xl transition-all duration-300 ${
            isSidebarCollapsed ? '-translate-x-[calc(100%+1rem)]' : 'translate-x-0'
          }`}
        >
          {/* Sidebar Top bar */}
          <div className="p-3 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm text-slate-100">
                {tabsConfig.find((t) => t.id === activeTab)?.label}
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                {getSidebarStatusLabel(controller)}
              </span>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => setIsSidebarCollapsed(true)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
                title="Ocultar panel lateral"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Sidebar Body with active tab component */}
          <div className="flex-1 p-3 overflow-hidden">
            {renderDesktopSidebarContent(controller)}
          </div>
        </div>
    </>
  );
}

function AppSidebarRestore({ controller }: AppShellProps) {
  const { isSidebarCollapsed, setIsSidebarCollapsed } = controller;
  return (
    <>
        {/* Collapsed Sidebar Restore Tab */}
        {isSidebarCollapsed && (
          <button
            onClick={() => setIsSidebarCollapsed(false)}
            className="hidden md:flex absolute top-13 left-3 z-20 items-center gap-1.5 px-3 py-2 bg-slate-900/90 backdrop-blur-md border border-slate-700/80 rounded-xl shadow-xl text-xs font-semibold text-slate-200 hover:text-white transition"
          >
            <ChevronRight className="w-4 h-4 text-emerald-400" />
          </button>
        )}
    </>
  );
}

function AppMobileDrawer({ controller, tabsConfig }: AppNavigationProps) {
  const { activeTab, setActiveTab, mobileDrawerHeight, setMobileDrawerHeight, routes, pois, pointP, nearResults, searchRadiusMeters, isLoading, visibleRouteIds, highlightedRouteId, favoriteLines, pointA, pointB, pointAAddress, pointBAddress, routeTarget, trips, activeTrip, favoriteTrips, matchingTripFavorite, alarmConfig, selectedPOI, user, dbConfigured, stats, customDataset, handleExecutePlanRoute, handleExecuteNearby, handleExecuteHighlightLine, handleExecuteGeofence, handleExecuteExplorePlaces, handleSearchBusinesses, businessSearchResults, handleToggleRouteVisibility, handleShowAllRoutes, handleHideAllRoutes, handleHighlightRoute, handleZoomToRoute, handleToggleFavoriteLine, handleOpenFeedback, setSearchRadiusMeters, handleLocateUser, setPointP, handleSetPointAs, setRouteTarget, handleSwapPoints, setPointA, setPointB, handleSelectTrip, handleOpenGeofenceForTarget, handleOpenNavigationAnimation, handleToggleFavoriteTrip, handleApplyFavoriteTrip, handleDeleteFavorite, setSelectedPOI, setIsAddPlaceModalOpen, handleDeletePlace, handleLoadCustomFile, loadDefaultDataset, handleToggleCustomDatasetVisibility, handleChangeCustomDatasetColor, handleClearCustomDataset, pickedBusinessCoords, businessLocationPickIndex, handleStartPickBusinessCoords, setIsAuthModalOpen, showToast } = controller;
  const mobileTabContainerRef = useRef<HTMLDivElement>(null);
  const mobileTabItemRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  useEffect(() => {
    const el = mobileTabItemRefs.current[activeTab];
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  }, [activeTab]);
  return (
    <>
        {/* Mobile Bottom Sheet Drawer */}
        <div
          className={`md:hidden flex flex-col absolute left-0 right-0 bottom-0 z-30 pb-[env(safe-area-inset-bottom)] bg-slate-900/95 backdrop-blur-xl border-t border-slate-700/80 rounded-t-2xl shadow-2xl transition-all duration-300 ${
            mobileDrawerHeight === 'collapsed'
              ? 'h-16'
              : mobileDrawerHeight === 'half'
              ? 'h-[48dvh]'
              : 'h-[85dvh]'
          }`}
        >
          {/* Drawer Handle & Tabs */}
          <div className="flex-none p-2 border-b border-slate-800 flex items-center justify-between gap-1">
            <div className="flex items-center min-w-0 flex-1 relative">
              <button
                type="button"
                onClick={() => {
                  mobileTabContainerRef.current?.scrollBy({ left: -110, behavior: 'smooth' });
                }}
                className="p-1 -ml-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg shrink-0 transition"
                aria-label="Desplazar pestañas a la izquierda"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div
                ref={mobileTabContainerRef}
                className="flex items-center gap-1.5 overflow-x-auto no-scrollbar touch-pan-x scroll-smooth flex-1 min-w-0 px-1 py-0.5"
              >
                {tabsConfig.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      ref={(el) => {
                        mobileTabItemRefs.current[tab.id] = el;
                      }}
                      data-testid={`mobile-tab-${tab.id}`}
                      aria-label={`Pestaña ${tab.label}`}
                      onClick={() => {
                        setActiveTab(tab.id);
                        if (mobileDrawerHeight === 'collapsed') {
                          setMobileDrawerHeight('half');
                        }
                      }}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 select-none whitespace-nowrap transition active:scale-95 ${
                        isActive
                          ? 'bg-emerald-600 text-white shadow-md shadow-emerald-950/60 font-bold'
                          : 'text-slate-300 bg-slate-800/80 hover:bg-slate-800 hover:text-white border border-slate-700/60'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  mobileTabContainerRef.current?.scrollBy({ left: 110, behavior: 'smooth' });
                }}
                className="p-1 -mr-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg shrink-0 transition"
                aria-label="Desplazar pestañas a la derecha"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <button
              onClick={() => {
                setMobileDrawerHeight((prev) =>
                  prev === 'collapsed' ? 'half' : prev === 'half' ? 'full' : 'collapsed'
                );
              }}
              className="p-1.5 rounded-xl bg-slate-800/90 text-slate-300 hover:text-white flex-none border border-slate-700/60 ml-1 transition hover:bg-slate-700"
              title="Expandir o colapsar menú"
              aria-label="Expandir o colapsar panel móvil"
            >
              {mobileDrawerHeight === 'collapsed' ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Drawer Content */}
          {mobileDrawerHeight !== 'collapsed' && (
            <div className="flex-1 p-3 overflow-y-auto">
              {activeTab === 'copilot' && (
                <CopilotTab
                  pois={pois}
                  routes={routes}
                  onExecutePlanRoute={handleExecutePlanRoute}
                  onExecuteNearby={handleExecuteNearby}
                  onExecuteHighlightLine={handleExecuteHighlightLine}
                  onExecuteGeofence={handleExecuteGeofence}
                  onExecuteExplorePlaces={handleExecuteExplorePlaces}
                  onExecuteBusinessSearch={handleSearchBusinesses}
                  businessSearchResults={businessSearchResults}
                  onNavigateToTab={(tab) => setActiveTab(tab)}
                />
              )}

              {activeTab === 'lines' && (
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
              )}

              {activeTab === 'near' && (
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
              )}

              {activeTab === 'route' && (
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
                  onClearPoint={(t) => (t === 'A' ? setPointA(null) : setPointB(null))}
                  onSelectTrip={handleSelectTrip}
                  onSetGeofenceAlarm={handleOpenGeofenceForTarget}
                  isGeofenceActive={alarmConfig.isActive}
                  onOpenNavigationAnimation={handleOpenNavigationAnimation}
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
              )}

              {activeTab === 'places' && (
                <PlacesTab
                  pois={pois}
                  selectedPOI={selectedPOI}
                  user={user}
                  dbConfigured={dbConfigured}
                  onSelectPOI={setSelectedPOI}
                  onSetPointAs={handleSetPointAs}
                  onFlyToPOI={(poi) => setSelectedPOI(poi)}
                  onSetGeofenceAlarm={handleOpenGeofenceForTarget}
                  onOpenAddPlace={() => setIsAddPlaceModalOpen(true)}
                  onDeletePlace={handleDeletePlace}
                  onOpenFeedbackForPlace={(name) => handleOpenFeedback('place', name)}
                />
              )}

              {activeTab === 'business' && (
                <BusinessTab
                  user={user}
                  pickedCoordinates={pickedBusinessCoords}
                  pickedLocationIndex={businessLocationPickIndex}
                  onOpenAuth={() => setIsAuthModalOpen(true)}
                  onPickCoordinates={handleStartPickBusinessCoords}
                  onToast={showToast}
                />
              )}

              {activeTab === 'dataset' && (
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
              )}
            </div>
          )}
        </div>
    </>
  );
}

function AppOverlays({
  controller,
  mapStyle,
  onMapStyleChange,
}: AppShellProps & MapStyleProps) {
  const { isLoading, isGeofenceModalOpen, setIsGeofenceModalOpen, alarmConfig, pointB, pointBAddress, pointP, handleActivateGeofence, handleDeactivateGeofence, handleSimulateApproach, isSimulatingApproach, isSoundMuted, handleStopAlarm, handleMuteSound, toastMessage, isHelpOpen, setIsHelpOpen, isAnimationModalOpen, setIsAnimationModalOpen, selectedAnimationTrip, activeTrip, isPickingPlaceCoords, setIsPickingPlaceCoords, isPickingBusinessCoords, setIsPickingBusinessCoords, isPickingComplaintCoords, isTransportComplaintModalOpen, setIsTransportComplaintModalOpen, transportComplaintCoords, transportComplaintLocationAccuracy, transportComplaintResetToken, handleStartPickComplaintCoords, handleCancelPickComplaintCoords, handleSetTransportComplaintLocation, setIsAddPlaceModalOpen, isAuthModalOpen, setIsAuthModalOpen, user, setUser, dbConfigured, refreshCommunityData, showToast, handleSignOut, setIsModerationOpen, isAddPlaceModalOpen, allCategories, pickedPlaceCoords, isFeedbackModalOpen, setIsFeedbackModalOpen, feedbackDefaultTarget, isModerationOpen, handleOpenFeedback, handleOpenNavigationAnimation, handleOpenGeofenceForTarget, handleToggleLiveLocation, isLiveLocationActive, handleClearMap, mobileDrawerHeight, routes, setActiveTab, setMobileDrawerHeight, handleExecutePlanRoute, handleExecuteNearby, handleExecuteHighlightLine, handleExecuteGeofence, handleExecuteExplorePlaces, handleSearchBusinesses } = controller;
  const [isCopilotModalOpen, setIsCopilotModalOpen] = useState(false);
  const complaintLineOptions = Array.from(
    new Map(
      routes.map((route) => [
        route.label.trim(),
        { id: route.id, label: route.label.trim() },
      ])
    ).values()
  ).sort((first, second) => first.label.localeCompare(second.label, 'es'));
  return (
    <>
        {/* Floating Action Buttons */}
        <FloatingActions
          onToggleLiveLocation={handleToggleLiveLocation}
          isLiveLocationActive={isLiveLocationActive}
          onClearMap={handleClearMap}
          mapStyle={mapStyle}
          onMapStyleChange={onMapStyleChange}
          mobileDrawerHeight={mobileDrawerHeight}
          onOpenGeofenceModal={() => setIsGeofenceModalOpen(true)}
          isGeofenceActive={alarmConfig.isActive}
          onOpenCopilot={() => {
            setMobileDrawerHeight('collapsed');
            setIsCopilotModalOpen(true);
          }}
        />

        {isCopilotModalOpen && (
          <div
            className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/45 p-2 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] backdrop-blur-md md:hidden sm:items-center sm:p-4"
            onClick={() => setIsCopilotModalOpen(false)}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="mobile-copilot-title"
              className="flex h-[min(82dvh,720px)] max-h-[calc(100dvh-1rem)] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-white/20 bg-slate-900/65 text-slate-100 shadow-2xl shadow-black/50 backdrop-blur-2xl"
              onClick={(event) => event.stopPropagation()}
            >
              <header className="flex flex-none items-center justify-between border-b border-white/10 bg-white/[0.04] px-4 py-3">
                <div className="flex items-center gap-3">
                  <img
                    src="/assets/simu_navideño.svg"
                    alt=""
                    className="h-10 w-10 rounded-xl border border-white/15 bg-white/10 p-1"
                  />
                  <div>
                    <h2 id="mobile-copilot-title" className="text-sm font-bold">
                      Habla con SIMU
                    </h2>
                    <p className="text-[11px] text-slate-300">
                      Escribe o dicta tu consulta
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCopilotModalOpen(false)}
                  className="rounded-xl border border-white/10 bg-white/10 p-2 text-slate-200 transition hover:bg-white/15"
                  aria-label="Cerrar asistente"
                >
                  <X className="h-4 w-4" />
                </button>
              </header>
              <div className="min-h-0 flex-1 p-3">
                <CopilotTab
                  pois={controller.pois}
                  routes={routes}
                  onExecutePlanRoute={handleExecutePlanRoute}
                  onExecuteNearby={handleExecuteNearby}
                  onExecuteHighlightLine={handleExecuteHighlightLine}
                  onExecuteGeofence={handleExecuteGeofence}
                  onExecuteExplorePlaces={handleExecuteExplorePlaces}
                  onExecuteBusinessSearch={handleSearchBusinesses}
                  businessSearchResults={controller.businessSearchResults}
                  onNavigateToTab={(tab) => {
                    setActiveTab(tab);
                    setMobileDrawerHeight('half');
                    setIsCopilotModalOpen(false);
                  }}
                  compact
                />
              </div>
            </section>
          </div>
        )}

        {/* Active Geofence Floating Banner */}
        <GeofenceActiveBanner
          alarmConfig={alarmConfig}
          onOpenModal={() => setIsGeofenceModalOpen(true)}
          onCancelAlarm={handleDeactivateGeofence}
        />

        {/* Geofence Configuration & Status Modal */}
        <GeofenceModal
          isOpen={isGeofenceModalOpen}
          onClose={() => setIsGeofenceModalOpen(false)}
          alarmConfig={alarmConfig}
          pointB={pointB}
          pointBAddress={pointBAddress}
          pointP={pointP}
          onActivateAlarm={handleActivateGeofence}
          onDeactivateAlarm={handleDeactivateGeofence}
          onSimulateApproach={handleSimulateApproach}
          isSimulating={isSimulatingApproach}
        />

        {/* High Urgency Arrival Alarm Trigger Modal */}
        <GeofenceTriggerModal
          isOpen={alarmConfig.isTriggered}
          targetName={alarmConfig.targetName}
          targetCoords={alarmConfig.targetCoords}
          currentDistanceMeters={alarmConfig.currentDistanceMeters}
          thresholdMeters={alarmConfig.thresholdMeters}
          onStopAlarm={handleStopAlarm}
          onMuteSound={handleMuteSound}
          isSoundMuted={isSoundMuted}
        />

        {/* Floating Toast Notification */}
        {toastMessage && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-40 px-4 py-2 bg-slate-900/95 text-slate-100 text-xs font-medium rounded-full shadow-2xl border border-slate-700/80 animate-fade-in flex items-center gap-2 max-w-[90vw] truncate">
            <span className="w-2 h-2 rounded-full bg-emerald-400 flex-none animate-ping" />
            <span className="truncate">{toastMessage}</span>
          </div>
        )}

        {/* Info & Help Guide Modal */}
        <InfoModal isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} />

        {/* 3D Navigation Map Animation Studio Modal */}
        <NavigationAnimationModal
          isOpen={isAnimationModalOpen}
          onClose={() => setIsAnimationModalOpen(false)}
          trip={selectedAnimationTrip || activeTrip}
        />

        {/* Map coordinate picking banner when adding a new place */}
        {isPickingPlaceCoords && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-40 px-4 py-2 bg-emerald-950/95 text-emerald-100 text-xs font-semibold rounded-xl shadow-2xl border border-emerald-500/70 flex items-center gap-3">
            <span>Toca el mapa para fijar las coordenadas del nuevo lugar</span>
            <button
              type="button"
              onClick={() => {
                setIsPickingPlaceCoords(false);
                setIsAddPlaceModalOpen(true);
              }}
              className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px]"
            >
              Volver
            </button>
          </div>
        )}

        {isPickingBusinessCoords && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-40 flex items-center gap-3 rounded-xl border border-emerald-500/70 bg-emerald-950/95 px-4 py-2 text-xs font-semibold text-emerald-100 shadow-2xl">
            <span>Toca el mapa para marcar la sucursal</span>
            <button
              type="button"
              onClick={() => setIsPickingBusinessCoords(false)}
              className="rounded bg-slate-800 px-2 py-0.5 text-[11px] text-slate-200 hover:bg-slate-700"
            >
              Cancelar
            </button>
          </div>
        )}

        {isPickingComplaintCoords && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-40 px-4 py-2 bg-amber-950/95 text-amber-100 text-xs font-semibold rounded-xl shadow-2xl border border-amber-500/70 flex items-center gap-3">
            <span>Toca el mapa para señalar dónde ocurrió el incidente</span>
            <button
              type="button"
              onClick={handleCancelPickComplaintCoords}
              className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px]"
            >
              Volver
            </button>
          </div>
        )}

        {/* Google Auth Modal */}
        <AuthModal
          isOpen={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)}
          user={user}
          dbConfigured={dbConfigured}
          onAuthSuccess={(signedInUser) => {
            setUser(signedInUser);
            refreshCommunityData();
            showToast(`Bienvenido, ${signedInUser.displayName}`);
          }}
          onSignOut={handleSignOut}
          onOpenModeration={() => setIsModerationOpen(true)}
        />

        {/* Add Community/Private Place Modal */}
        <AddPlaceModal
          isOpen={isAddPlaceModalOpen}
          onClose={() => setIsAddPlaceModalOpen(false)}
          user={user}
          categories={allCategories}
          pickedCoords={pickedPlaceCoords}
          onStartPickFromMap={() => {
            setIsAddPlaceModalOpen(false);
            setIsPickingPlaceCoords(true);
          }}
          onOpenAuth={() => {
            setIsAddPlaceModalOpen(false);
            setIsAuthModalOpen(true);
          }}
          onCreated={refreshCommunityData}
          onToast={showToast}
        />

        {/* Community Feedback Modal */}
        <FeedbackModal
          isOpen={isFeedbackModalOpen}
          onClose={() => setIsFeedbackModalOpen(false)}
          defaultTargetType={feedbackDefaultTarget.type}
          defaultTargetRef={feedbackDefaultTarget.ref}
          onToast={showToast}
        />

        <TransportComplaintModal
          isOpen={isTransportComplaintModalOpen}
          resetToken={transportComplaintResetToken}
          lineOptions={complaintLineOptions}
          location={transportComplaintCoords}
          locationAccuracyMeters={transportComplaintLocationAccuracy}
          onLocationChange={handleSetTransportComplaintLocation}
          onStartPickLocation={handleStartPickComplaintCoords}
          onClose={() => setIsTransportComplaintModalOpen(false)}
        />

        {/* Admin Moderation Modal */}
        {user?.role === 'admin' && (
          <ModerationModal
            isOpen={isModerationOpen}
            onClose={() => setIsModerationOpen(false)}
            onChanged={refreshCommunityData}
            onToast={showToast}
          />
        )}
    </>
  );
}

export function AppShell({ controller }: AppShellProps) {
  const [mapStyle, setMapStyle] = useState<MapStyleKey>('liberty');

  return (
    <CopilotChatProvider>
      <div className="app-viewport relative w-screen min-h-0 overflow-hidden flex flex-col bg-slate-950 text-slate-100 font-sans">
        <AppHeader controller={controller} tabsConfig={tabsConfig} />
        <div className="relative min-h-0 flex-1 w-full overflow-hidden">
          <AppMap
            controller={controller}
            mapStyle={mapStyle}
            onMapStyleChange={setMapStyle}
          />
          <AppDesktopSidebar controller={controller} tabsConfig={tabsConfig} />
          <AppSidebarRestore controller={controller} />
          <AppMobileDrawer controller={controller} tabsConfig={tabsConfig} />
          <AppOverlays
            controller={controller}
            mapStyle={mapStyle}
            onMapStyleChange={setMapStyle}
          />
        </div>
      </div>
    </CopilotChatProvider>
  );
}
