import type { Coordinates } from '../../domain/geo.ts';
import { LocateFixed, MapPin } from 'lucide-react';

interface IncidentLocationProps {
  location: Coordinates | null;
  locationAccuracyMeters: number | null;
  isLocating: boolean;
  onUseGps: () => void;
  onPick: () => void;
  onClear: () => void;
}

export function IncidentLocation({
  location, locationAccuracyMeters, isLocating, onUseGps, onPick, onClear,
}: IncidentLocationProps) {
  return (
    <div>
      <span className="block text-[11px] font-medium text-slate-300 mb-1">
        Ubicación del incidente (opcional)
      </span>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onUseGps}
          disabled={isLocating}
          className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-60 border border-slate-700 text-xs text-slate-200 inline-flex items-center gap-1.5"
        >
          <LocateFixed className="w-3.5 h-3.5" />
          {isLocating ? 'Buscando…' : 'Usar mi ubicación'}
        </button>
        <button
          type="button"
          onClick={onPick}
          className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 inline-flex items-center gap-1.5"
        >
          <MapPin className="w-3.5 h-3.5" />
          Marcar en el mapa
        </button>
        {location && (
          <button
            type="button"
            onClick={onClear}
            className="px-3 py-2 rounded-lg text-xs text-slate-400 hover:text-white"
          >
            Quitar ubicación
          </button>
        )}
      </div>
      {location && (
        <p className="mt-1.5 text-[11px] text-emerald-300">
          Ubicación añadida
          {locationAccuracyMeters !== null
            ? ` · precisión aproximada ${Math.round(locationAccuracyMeters)} m`
            : ''}
        </p>
      )}
      <p className="mt-1 text-[10px] text-slate-500">
        Solo se comparte si la agregas. No se registra tu ubicación en
        segundo plano.
      </p>
    </div>
  );
}
