import { MapComponent } from '../../features/map/MapComponent.tsx';
import { LocationCard } from '../../features/map/LocationCard.tsx';
import type { Coordinates } from '../../domain/geo.ts';
import { useController, type MapStyleProps } from '../ControllerContext.ts';

export function AppMap({
  mapStyle,
  onMapStyleChange,
}: MapStyleProps) {
  const {
    ui: {
      activeTab, setActiveTab, setLocationCard, setMobileDrawerHeight, locationCard,
    },
    network: { geoJsonData, visibleRouteIds, highlightedRouteId, customDataset, handleHighlightRoute },
    planner: {
      pointP, searchRadiusMeters, pointA, pointB, routeTarget, activeTrip,
      setPointB, setPointBAddress, setRouteTarget, setPointP, setSearchRadiusMeters,
    },
    tracking: { liveLocation, isLiveLocationActive },
    community: { selectedPOI },
    businesses: { businessSearchResults },
    copilot: { handleNavigateToBusiness },
    showToast,
    handleMapClickPoint,
  } = useController();

  const handleSetLocationDestination = (coords: Coordinates) => {
    setPointB(coords);
    setPointBAddress('Punto seleccionado');
    setRouteTarget('B');
    setActiveTab('route');
    setMobileDrawerHeight('half');
    setLocationCard(null);
    showToast('Punto seleccionado establecido como destino');
  };
  const handleSearchNearby = (coords: Coordinates) => {
    setPointP(coords);
    setSearchRadiusMeters(500);
    setActiveTab('near');
    setMobileDrawerHeight('half');
    setLocationCard(null);
    showToast('Buscando micros cerca del punto');
  };
  const handleShareLocation = async (coords: Coordinates) => {
    const [lon, lat] = coords;
    const url = `https://www.google.com/maps?q=${lat.toFixed(6)},${lon.toFixed(6)}`;
    const text = `Punto seleccionado: ${lat.toFixed(6)}, ${lon.toFixed(6)}\n${url}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Punto seleccionado', text, url });
        showToast('Punto compartido');
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        showToast('Coordenadas copiadas');
      } else {
        showToast('No se pudo compartir en este navegador');
      }
    } catch (error: unknown) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      console.warn('No se pudo compartir el punto:', error);
      showToast('No se pudo compartir el punto');
    }
  };

  return (
    <div className="relative h-full w-full">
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
        locationCardCoords={locationCard?.coords ?? null}
        onBusinessDirections={handleNavigateToBusiness}
        onLocationLongPress={(coords) => {
          setLocationCard({ coords });
          setMobileDrawerHeight('half');
        }}
      />
      {locationCard && (
        <div className="absolute bottom-5 left-1/2 z-40 hidden w-[22rem] max-w-[calc(100%-2rem)] -translate-x-1/2 rounded-2xl border border-slate-700/80 bg-slate-900/95 shadow-2xl shadow-black/50 backdrop-blur-xl md:block">
          <LocationCard
            coords={locationCard.coords}
            variant="mobile"
            onClose={() => setLocationCard(null)}
            onSetDestination={handleSetLocationDestination}
            onSearchNearby={handleSearchNearby}
            onShare={handleShareLocation}
          />
        </div>
      )}
    </div>
  );
}
