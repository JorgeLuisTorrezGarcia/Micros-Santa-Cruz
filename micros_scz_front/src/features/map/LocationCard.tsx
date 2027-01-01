import { MapPin, Navigation, Radar, Share2, X } from 'lucide-react';
import type { Coordinates } from '../../domain/geo.ts';

interface LocationCardProps {
  coords: Coordinates;
  variant: 'desktop' | 'mobile';
  onClose: () => void;
  onSetDestination: (coords: Coordinates) => void;
  onSearchNearby: (coords: Coordinates) => void;
  onShare: (coords: Coordinates) => void;
}

function formatCoordinate(value: number): string {
  return value.toFixed(6);
}

export function LocationCard({
  coords,
  variant,
  onClose,
  onSetDestination,
  onSearchNearby,
  onShare,
}: LocationCardProps) {
  const [lon, lat] = coords;
  return (
    <section
      aria-label="Información del punto seleccionado"
      className={variant === 'desktop'
        ? 'flex h-full min-h-0 flex-col'
        : 'flex h-full min-h-0 flex-col'}
    >
      {variant === 'desktop' && (
        <header className="flex flex-none items-center justify-between border-b border-slate-800 px-3 py-2.5">
          <div>
            <h2 className="text-xs font-bold text-slate-100">Punto seleccionado</h2>
            <p className="text-[10px] text-slate-400">Información de ubicación</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
            aria-label="Cerrar información del punto"
          >
            <X className="h-4 w-4" />
          </button>
        </header>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        <article className="rounded-2xl border border-slate-700/80 bg-slate-950/70 p-3 shadow-lg shadow-black/20">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-400/25 bg-sky-500/10 text-sky-300">
              <MapPin className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-bold text-slate-100">Punto en el mapa</h3>
              <p className="mt-1 text-[11px] text-slate-400">
                {formatCoordinate(lat)}, {formatCoordinate(lon)}
              </p>
            </div>
            {variant === 'mobile' && (
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
                aria-label="Cerrar información del punto"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => onSetDestination(coords)}
              className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border border-emerald-400/25 bg-emerald-600 px-2 text-[11px] font-bold text-white shadow-md shadow-emerald-950/40 transition active:scale-[0.98] hover:bg-emerald-500"
            >
              <Navigation className="h-5 w-5" />
              Destino
            </button>
            <button
              type="button"
              onClick={() => onSearchNearby(coords)}
              className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border border-sky-400/25 bg-sky-600/15 px-2 text-[11px] font-bold text-sky-100 shadow-md shadow-sky-950/20 transition active:scale-[0.98] hover:bg-sky-600/25"
            >
              <Radar className="h-5 w-5" />
              Cerca
            </button>
            <button
              type="button"
              onClick={() => onShare(coords)}
              className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border border-slate-600 bg-slate-800 px-2 text-[11px] font-bold text-slate-100 shadow-md shadow-black/20 transition active:scale-[0.98] hover:bg-slate-700"
            >
              <Share2 className="h-5 w-5" />
              Compartir
            </button>
          </div>
        </article>
      </div>
    </section>
  );
}
