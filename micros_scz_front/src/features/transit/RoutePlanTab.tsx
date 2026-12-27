import type { FavoriteRouteItem } from '../../domain/account.ts';
import type { Coordinates } from '../../domain/geo.ts';
import type { TripOption } from '../../domain/transit.ts';
import React, { useState } from 'react';
import { Route, BellRing, Star, Trash2 } from 'lucide-react';
import { RouteTripCard } from './RouteTripCard.tsx';
import { type RoutePointsPanelProps, RoutePointsPanel } from './RoutePointsPanel.tsx';

interface RoutePlanTabProps extends RoutePointsPanelProps {
  favoriteTrips?: FavoriteRouteItem[];
  trips: TripOption[];
  activeTrip: TripOption | null;
  isLoading: boolean;
  onSelectTrip: (trip: TripOption) => void;
  onSetGeofenceAlarm?: (target: Coordinates, name: string) => void;
  isGeofenceActive?: boolean;
  onOpenNavigationAnimation?: (trip: TripOption) => void;
  onApplyFavoriteTrip?: (fav: FavoriteRouteItem) => void;
  onDeleteFavoriteTrip?: (id: string) => void;
}

function FavoriteTripsList({
  favoriteTrips,
  onApplyFavoriteTrip,
  onDeleteFavoriteTrip,
}: {
  favoriteTrips: FavoriteRouteItem[];
  onApplyFavoriteTrip?: (favorite: FavoriteRouteItem) => void;
  onDeleteFavoriteTrip?: (id: string) => void;
}) {
  if (favoriteTrips.length === 0) return null;
  return (
    <>
      {/* Saved Favorite Trips Quick List */}
      {favoriteTrips.length > 0 && (
        <div className="p-2 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1.5">
          <p className="text-[11px] font-semibold text-amber-300 flex items-center gap-1.5">
            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
            <span className="tabular-nums">
              Rutas favoritos ({favoriteTrips.length})
            </span>
          </p>
          <div className="space-y-1 max-h-24 overflow-y-auto pr-0.5">
            {favoriteTrips.map((fav) => (
              <div
                key={fav.id}
                className="flex items-center justify-between gap-2 px-2 py-1 rounded-lg bg-slate-800/70 border border-slate-700/70 text-[11px]"
              >
                <button
                  type="button"
                  onClick={() => onApplyFavoriteTrip?.(fav)}
                  className="text-left text-slate-200 hover:text-emerald-300 truncate flex-1 font-medium"
                >
                  {fav.title}
                </button>
                {onDeleteFavoriteTrip && (
                  <button
                    type="button"
                    onClick={() => onDeleteFavoriteTrip(fav.id)}
                    className="p-0.5 text-slate-500 hover:text-rose-400 transition shrink-0"
                    title="Eliminar viaje favorito"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

export const RoutePlanTab: React.FC<RoutePlanTabProps> = ({
  pointA,
  pointB,
  pointAAddress,
  pointBAddress,
  routeTarget,
  trips,
  activeTrip,
  isLoading,
  favoriteTrips = [],
  isCurrentTripFavorited = false,
  onSetRouteTarget,
  onSwapPoints,
  onUseCurrentLocationForA,
  onClearPoint,
  onSelectTrip,
  onSetGeofenceAlarm,
  isGeofenceActive,
  onOpenNavigationAnimation,
  onToggleFavoriteTrip,
  onApplyFavoriteTrip,
  onDeleteFavoriteTrip,
  onOpenFeedbackForTrip,
}) => {
  const [expandedTripId, setExpandedTripId] = useState<string | null>(
    activeTrip?.id || null
  );

  const minWalkMeters = Math.min(...trips.map(trip => trip.totalWalkMeters));

  return (
    <div className="flex flex-col h-full space-y-2.5">
      <RoutePointsPanel
        pointA={pointA}
        pointB={pointB}
        pointAAddress={pointAAddress}
        pointBAddress={pointBAddress}
        routeTarget={routeTarget}
        isCurrentTripFavorited={isCurrentTripFavorited}
        onSetRouteTarget={onSetRouteTarget}
        onSwapPoints={onSwapPoints}
        onUseCurrentLocationForA={onUseCurrentLocationForA}
        onClearPoint={onClearPoint}
        onToggleFavoriteTrip={onToggleFavoriteTrip}
        onOpenFeedbackForTrip={onOpenFeedbackForTrip}
      />

      <FavoriteTripsList
        favoriteTrips={favoriteTrips}
        onApplyFavoriteTrip={onApplyFavoriteTrip}
        onDeleteFavoriteTrip={onDeleteFavoriteTrip}
      />

      {/* Geofence Proximity Alarm banner for Point B */}
      {pointB && onSetGeofenceAlarm && (
        <div className="p-2.5 rounded-xl bg-amber-950/40 border border-amber-600/40 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400 shrink-0">
              <BellRing className="w-4 h-4 animate-pulse" />
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-amber-200 text-xs truncate">
                {isGeofenceActive
                  ? 'Alerta de Bajada Activa'
                  : 'Alerta de Bajada GPS'}
              </p>
              <p className="text-[11px] text-slate-300 truncate">
                {isGeofenceActive
                  ? 'Avisará con sonido y vibración al llegar'
                  : 'Avísame a 100, 200 o 300 m antes del destino'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              onSetGeofenceAlarm(pointB, pointBAddress || 'Punto B (Destino)')
            }
            className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 transition ${
              isGeofenceActive
                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                : 'bg-amber-600 hover:bg-amber-500 text-white'
            }`}
          >
            {isGeofenceActive ? 'Configurar' : 'Activar'}
          </button>
        </div>
      )}

      {/* Trip Calculation Results Header */}
      <div className="flex items-center justify-between text-xs px-0.5">
        <span className="text-slate-300 font-medium tabular-nums">
          {isLoading
            ? 'Calculando mejores combinaciones con calles...'
            : pointA && pointB
            ? `${trips.length} opción(es) priorizando menor caminata`
            : 'Fija los puntos A y B en el mapa'}
        </span>
      </div>

      {/* Trips list */}
      <div className="flex-1 overflow-y-auto space-y-2 pr-1 -mr-1">
        {!pointA || !pointB ? (
          <div className="text-center py-8 px-4 text-slate-400">
            <Route className="w-10 h-10 mx-auto text-slate-600 mb-2 stroke-1" />
            <p className="font-medium text-slate-300">Planificador de Rutas</p>
            <p className="text-xs mt-1 text-slate-400 leading-relaxed">
              1. Toca <strong>A</strong> o haz clic en el mapa para marcar tu
              origen.
              <br />
              2. Toca <strong>B</strong> en tu destino para calcular la ruta que
              te haga <strong>caminar lo menos posible</strong>.
            </p>
          </div>
        ) : trips.length === 0 ? (
          <div className="text-center py-8 px-4 bg-slate-800/30 rounded-xl border border-slate-800 text-slate-400">
            <p className="font-medium text-slate-300">
              Sin ruta directa cercana
            </p>
            <p className="text-xs mt-1 text-slate-400">
              Prueba tocando un punto más cercano a una avenida, radial o anillo
              principal de Santa Cruz.
            </p>
          </div>
        ) : (
          trips.map((trip) => (
            <RouteTripCard
              key={trip.id}
              trip={trip}
              activeTrip={activeTrip}
              expandedTripId={expandedTripId}
              minWalkMeters={minWalkMeters}
              setExpandedTripId={setExpandedTripId}
              onSelectTrip={onSelectTrip}
              onOpenNavigationAnimation={onOpenNavigationAnimation}
            />
          ))
        )}
      </div>
    </div>
  );
};
