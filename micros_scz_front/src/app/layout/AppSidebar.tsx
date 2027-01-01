import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react';
import { ChevronDown, ChevronUp, ChevronLeft, ChevronRight } from 'lucide-react';
import { useController } from '../ControllerContext.ts';
import type { AppController } from '../useAppController.ts';
import { tabsConfig } from '../tabs.tsx';
import { ActiveTabContent } from './ActiveTabContent.tsx';
import { BusinessSearchResults } from '../../features/businesses/BusinessSearchResults.tsx';
import { LocationCard } from '../../features/map/LocationCard.tsx';

function getSidebarStatusLabel(controller: AppController) {
  const {
    ui: { activeTab },
    network: { routes },
    planner: { pointP, nearResults, pointA, pointB, trips },
    community: { pois },
  } = controller;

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

export function AppSidebarRestore() {
  const {
    ui: { isSidebarCollapsed, setIsSidebarCollapsed },
  } = useController();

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

export function AppSidebar() {
  const controller = useController();
  const {
    ui: {
      activeTab, setActiveTab, mobileDrawerHeight, setMobileDrawerHeight, isSidebarCollapsed,
      setIsSidebarCollapsed, locationCard, setLocationCard,
    },
    businesses: {
      businessSearchQuery, businessSearchResults, clearBusinessSearch,
    },
    copilot: { handleNavigateToBusiness },
    planner: {
      setPointB, setPointBAddress, setRouteTarget, setPointP, setSearchRadiusMeters,
    },
    showToast,
  } = controller;

  const mobileTabContainerRef = useRef<HTMLDivElement>(null);
  const mobileTabItemRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const sheetDragStartY = useRef<number | null>(null);
  const showBusinessResults =
    activeTab === 'copilot' && businessSearchResults !== null;
  const showLocationCard = locationCard !== null;
  const handleClearBusinessResults = () => {
    clearBusinessSearch();
    setMobileDrawerHeight('collapsed');
  };
  const handleClearLocationCard = () => {
    setLocationCard(null);
    setMobileDrawerHeight('collapsed');
  };
  const handleSetLocationDestination = (coords: [number, number]) => {
    setPointB(coords);
    setPointBAddress('Punto seleccionado');
    setRouteTarget('B');
    setActiveTab('route');
    setMobileDrawerHeight('half');
    setLocationCard(null);
    showToast('Punto seleccionado establecido como destino');
  };
  const handleSearchNearby = (coords: [number, number]) => {
    setPointP(coords);
    setSearchRadiusMeters(500);
    setActiveTab('near');
    setMobileDrawerHeight('half');
    setLocationCard(null);
    showToast('Buscando micros cerca del punto');
  };
  const handleShareLocation = async (coords: [number, number]) => {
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
  useEffect(() => {
    const el = mobileTabItemRefs.current[activeTab];
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  }, [activeTab]);

  const handleSheetPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    sheetDragStartY.current = event.clientY;
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const handleSheetPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (sheetDragStartY.current === null) return;
    const distance = sheetDragStartY.current - event.clientY;
    sheetDragStartY.current = null;
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (distance > 36) {
      setMobileDrawerHeight((current) =>
        current === 'collapsed' ? 'half' : current === 'half' ? 'full' : 'full'
      );
    } else if (distance < -36) {
      setMobileDrawerHeight((current) =>
        current === 'full' ? 'half' : current === 'half' ? 'collapsed' : 'collapsed'
      );
    }
  };
  return (
    <>
      <div
        className={`flex flex-col absolute left-0 right-0 bottom-0 z-30 pb-[env(safe-area-inset-bottom)] bg-slate-900/95 backdrop-blur-xl border-t border-slate-700/80 rounded-t-2xl shadow-2xl transition-all duration-300 md:top-3 md:left-3 md:bottom-3 md:right-auto md:z-20 md:h-auto md:w-96 lg:w-[26rem] md:pb-0 md:bg-slate-900/92 md:border md:border-slate-700/70 md:rounded-2xl ${
          isSidebarCollapsed ? 'md:-translate-x-[calc(100%+1rem)]' : ''
        } ${
          locationCard ? 'md:hidden' : ''
        } ${
          mobileDrawerHeight === 'collapsed'
            ? 'h-16'
            : mobileDrawerHeight === 'half'
            ? 'h-[48dvh]'
            : 'h-[85dvh]'
        }`}
      >
        {/* Sidebar Top bar */}
        <div className="hidden p-3 border-b border-slate-800 md:flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm text-slate-100">
              {showBusinessResults
                ? 'Negocios encontrados'
                : tabsConfig.find((t) => t.id === activeTab)?.label}
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
              {showBusinessResults
                ? `${businessSearchResults?.length ?? 0} encontrados`
                : getSidebarStatusLabel(controller)}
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

        {showLocationCard ? (
          <div
            className="relative flex h-14 flex-none touch-none items-center justify-between border-b border-slate-800 px-3 md:hidden"
            onPointerDown={handleSheetPointerDown}
            onPointerUp={handleSheetPointerUp}
            onPointerCancel={(event) => {
              sheetDragStartY.current = null;
              if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
                event.currentTarget.releasePointerCapture(event.pointerId);
              }
            }}
          >
            <span className="pointer-events-none absolute left-1/2 top-1.5 h-1 w-12 -translate-x-1/2 rounded-full bg-slate-500" />
            <div className="min-w-0 pt-2">
              <h2 className="truncate text-xs font-bold text-slate-100">Punto seleccionado</h2>
              <p className="text-[10px] text-slate-400">Coordenadas e información</p>
            </div>
            <button
              type="button"
              onClick={handleClearLocationCard}
              className="mt-1 rounded-xl border border-slate-700 bg-slate-800 p-2 text-slate-300"
              aria-label="Cerrar información del punto"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
          </div>
        ) : showBusinessResults ? (
          <div
            className="relative flex h-14 flex-none touch-none items-center justify-between border-b border-slate-800 px-3 md:hidden"
            onPointerDown={handleSheetPointerDown}
            onPointerUp={handleSheetPointerUp}
            onPointerCancel={(event) => {
              sheetDragStartY.current = null;
              if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
                event.currentTarget.releasePointerCapture(event.pointerId);
              }
            }}
          >
            <span className="pointer-events-none absolute left-1/2 top-1.5 h-1 w-12 -translate-x-1/2 rounded-full bg-slate-500" />
            <div className="min-w-0 pt-2">
              <h2 className="truncate text-xs font-bold text-slate-100">Negocios encontrados</h2>
              <p className="text-[10px] text-slate-400">
                {businessSearchResults?.length ?? 0} resultado(s)
              </p>
            </div>
            <button
              type="button"
              onClick={handleClearBusinessResults}
              className="mt-1 rounded-xl border border-slate-700 bg-slate-800 p-2 text-slate-300"
              aria-label="Cerrar resultados de negocios"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div
            className="relative md:hidden flex-none touch-none pt-4 pb-2 px-2 border-b border-slate-800 flex items-center justify-between gap-1"
            onPointerDown={handleSheetPointerDown}
            onPointerUp={handleSheetPointerUp}
            onPointerCancel={(event) => {
              sheetDragStartY.current = null;
              if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
                event.currentTarget.releasePointerCapture(event.pointerId);
              }
            }}
          >
            <span className="pointer-events-none absolute left-1/2 top-2 h-1 w-12 -translate-x-1/2 rounded-full bg-slate-500" />
            <div className="flex items-center min-w-0 flex-1 relative">
              <button
                type="button"
                onClick={() => mobileTabContainerRef.current?.scrollBy({ left: -110, behavior: 'smooth' })}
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
                      ref={(el) => { mobileTabItemRefs.current[tab.id] = el; }}
                      data-testid={`mobile-tab-${tab.id}`}
                      aria-label={`Pestaña ${tab.label}`}
                      onClick={() => {
                        setActiveTab(tab.id);
                        if (mobileDrawerHeight === 'collapsed') setMobileDrawerHeight('half');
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
                onClick={() => mobileTabContainerRef.current?.scrollBy({ left: 110, behavior: 'smooth' })}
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
              {mobileDrawerHeight === 'collapsed'
                ? <ChevronUp className="w-4 h-4" />
                : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>
        )}

        <div className={`min-h-0 flex-1 p-3 overflow-y-auto md:block md:overflow-hidden ${
          mobileDrawerHeight === 'collapsed' ? 'hidden' : ''
        }`}>
          {showLocationCard ? (
            <div className="h-full md:hidden">
              <LocationCard
                coords={locationCard!.coords}
                variant="mobile"
                onClose={handleClearLocationCard}
                onSetDestination={handleSetLocationDestination}
                onSearchNearby={handleSearchNearby}
                onShare={handleShareLocation}
              />
            </div>
          ) : showBusinessResults ? (
            <>
              <div className="h-full md:hidden">
                <BusinessSearchResults
                  results={businessSearchResults ?? []}
                  query={businessSearchQuery}
                  variant="mobile"
                  onClear={handleClearBusinessResults}
                  onDirections={handleNavigateToBusiness}
                />
              </div>
              <div className="hidden h-full md:block">
                <BusinessSearchResults
                  results={businessSearchResults ?? []}
                  query={businessSearchQuery}
                  variant="desktop"
                  onClear={handleClearBusinessResults}
                  onDirections={handleNavigateToBusiness}
                />
              </div>
            </>
          ) : (
            <ActiveTabContent />
          )}
        </div>
      </div>
    </>
  );
}
