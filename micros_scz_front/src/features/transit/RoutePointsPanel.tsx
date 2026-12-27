import type { Coordinates } from '../../domain/geo.ts';
import { ArrowUpDown, Navigation, X, Star, MessageSquarePlus } from 'lucide-react';

export interface RoutePointsPanelProps {
  pointA: Coordinates | null;
  pointB: Coordinates | null;
  pointAAddress: string;
  pointBAddress: string;
  routeTarget: 'A' | 'B';
  isCurrentTripFavorited?: boolean;
  onSetRouteTarget: (target: 'A' | 'B') => void;
  onSwapPoints: () => void;
  onUseCurrentLocationForA: () => void;
  onClearPoint: (target: 'A' | 'B') => void;
  onToggleFavoriteTrip?: () => void;
  onOpenFeedbackForTrip?: () => void;
}

const ROUTE_POINT_STYLES = {
  A: {
    activeButton: 'bg-emerald-500 text-white border-emerald-400 ring-2 ring-emerald-500/30',
    inactiveButton: 'bg-emerald-950/80 text-emerald-400 border-emerald-700/60 hover:bg-emerald-900/60',
    activeField: 'bg-slate-900 border-emerald-500/80 text-emerald-300 ring-1 ring-emerald-500/30',
    inactiveField: 'bg-slate-900/60 border-slate-700/70 text-slate-200 hover:border-slate-600',
  },
  B: {
    activeButton: 'bg-rose-500 text-white border-rose-400 ring-2 ring-rose-500/30',
    inactiveButton: 'bg-rose-950/80 text-rose-400 border-rose-700/60 hover:bg-rose-900/60',
    activeField: 'bg-slate-900 border-rose-500/80 text-rose-300 ring-1 ring-rose-500/30',
    inactiveField: 'bg-slate-900/60 border-slate-700/70 text-slate-200 hover:border-slate-600',
  },
} as const;

function PointLocationLabel({
  target,
  active,
  coords,
  address,
}: {
  target: 'A' | 'B';
  active: boolean;
  coords: Coordinates | null;
  address: string;
}) {
  if (coords) {
    return <>{address || `${coords[1].toFixed(5)}, ${coords[0].toFixed(5)}`}</>;
  }

  const prompt = target === 'A' ? 'Fijar Origen A...' : 'Fijar Destino B...';
  return (
    <span className="text-slate-400 italic">
      {active ? `Toca el mapa para fijar Punto ${target}` : prompt}
    </span>
  );
}

function RoutePointField({
  target,
  activeTarget,
  coords,
  address,
  onSetTarget,
  onClearPoint,
  onUseCurrentLocation,
}: {
  target: 'A' | 'B';
  activeTarget: 'A' | 'B';
  coords: Coordinates | null;
  address: string;
  onSetTarget: (target: 'A' | 'B') => void;
  onClearPoint: (target: 'A' | 'B') => void;
  onUseCurrentLocation?: () => void;
}) {
  const isOrigin = target === 'A';
  const isActive = activeTarget === target;
  const styles = ROUTE_POINT_STYLES[target];
  const buttonClass = isActive ? styles.activeButton : styles.inactiveButton;
  const fieldClass = isActive ? styles.activeField : styles.inactiveField;

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={() => onSetTarget(target)}
        className={`w-7 h-7 rounded-lg font-bold text-xs flex items-center justify-center transition border ${buttonClass}`}
        title={`Seleccionar en el mapa para Punto ${target}`}
      >
        {target}
      </button>
      <div
        onClick={() => onSetTarget(target)}
        className={`flex-1 px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer truncate transition ${fieldClass}`}
      >
        <PointLocationLabel
          target={target}
          active={isActive}
          coords={coords}
          address={address}
        />
      </div>
      {isOrigin && (
        <button
          onClick={onUseCurrentLocation}
          className="p-1.5 rounded-lg bg-slate-700/60 hover:bg-slate-700 text-slate-300 hover:text-white transition"
          title="Usar mi ubicación GPS actual"
        >
          <Navigation className="w-3.5 h-3.5 text-emerald-400" />
        </button>
      )}
      {coords && (
        <button
          onClick={() => onClearPoint(target)}
          className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700/60 transition"
          title={`Limpiar punto ${target}`}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

function RoutePointsActions({
  pointA,
  pointB,
  isCurrentTripFavorited,
  onToggleFavoriteTrip,
  onOpenFeedbackForTrip,
}: Pick<RoutePointsPanelProps, 'pointA' | 'pointB' | 'isCurrentTripFavorited' | 'onToggleFavoriteTrip' | 'onOpenFeedbackForTrip'>) {
  return (
    <div className="flex items-center justify-between pt-1 text-[11px] gap-2">
      <span className="text-slate-400 truncate">
        {pointA && pointB
          ? 'Calculado con red de calles'
          : 'Selecciona ambos puntos para calcular'}
      </span>
      <div className="flex items-center gap-1.5 shrink-0">
        {pointA && pointB && onToggleFavoriteTrip && (
          <button
            type="button"
            onClick={onToggleFavoriteTrip}
            className={`px-2 py-0.5 rounded-md border text-[11px] font-medium flex items-center gap-1 transition ${
              isCurrentTripFavorited
                ? 'bg-amber-950/60 border-amber-700/60 text-amber-300'
                : 'bg-slate-900/80 border-slate-700 text-slate-300 hover:text-white'
            }`}
            title="Guardar ruta en favoritos"
          >
            <Star
              className={`w-3 h-3 ${
                isCurrentTripFavorited
                  ? 'text-amber-400 fill-amber-400'
                  : 'text-slate-400'
              }`}
            />
            <span>{isCurrentTripFavorited ? 'Guardado' : 'Guardar'}</span>
          </button>
        )}
        {pointA && pointB && onOpenFeedbackForTrip && (
          <button
            type="button"
            onClick={onOpenFeedbackForTrip}
            className="p-1 rounded-md bg-slate-900/80 border border-slate-700 text-slate-400 hover:text-slate-200 transition"
            title="Reportar precisión de este viaje"
          >
            <MessageSquarePlus className="w-3 h-3" />
          </button>
        )}
      </div>
    </div>
  );
}

export function RoutePointsPanel(props: RoutePointsPanelProps) {
  const {
    pointA, pointB, pointAAddress, pointBAddress, routeTarget,
    isCurrentTripFavorited = false, onSetRouteTarget,
    onSwapPoints, onUseCurrentLocationForA, onClearPoint,
    onToggleFavoriteTrip, onOpenFeedbackForTrip,
  } = props;
  return (
    <>
      {/* Origin / Destination Box */}
      <div className="p-3 rounded-xl bg-slate-800/70 border border-slate-700/80 space-y-2 relative">
        <RoutePointField
          target="A"
          activeTarget={routeTarget}
          coords={pointA}
          address={pointAAddress}
          onSetTarget={onSetRouteTarget}
          onClearPoint={onClearPoint}
          onUseCurrentLocation={onUseCurrentLocationForA}
        />

        {/* Swap points & separator */}
        <div className="flex items-center justify-between px-2">
          <div className="h-px bg-slate-700/60 flex-1 ml-7 mr-2" />
          <button
            onClick={onSwapPoints}
            className="p-1 rounded-md bg-slate-700/80 hover:bg-slate-700 text-slate-300 hover:text-white transition border border-slate-600/60"
            title="Invertir Origen y Destino"
          >
            <ArrowUpDown className="w-3 h-3 text-slate-300" />
          </button>
        </div>

        <RoutePointField
          target="B"
          activeTarget={routeTarget}
          coords={pointB}
          address={pointBAddress}
          onSetTarget={onSetRouteTarget}
          onClearPoint={onClearPoint}
        />

        <RoutePointsActions
          pointA={pointA}
          pointB={pointB}
          isCurrentTripFavorited={isCurrentTripFavorited}
          onToggleFavoriteTrip={onToggleFavoriteTrip}
          onOpenFeedbackForTrip={onOpenFeedbackForTrip}
        />
      </div>
    </>
  );
}
