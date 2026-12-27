import { Crosshair, Lock, Globe, Navigation } from 'lucide-react';

interface PlaceLocationFieldsProps {
  latStr: string;
  lonStr: string;
  addressDir: string;
  onLatitudeChange: (value: string) => void;
  onLongitudeChange: (value: string) => void;
  onAddressChange: (value: string) => void;
  onStartPickFromMap: () => void;
  onUseGps: () => void;
}

export function PlaceLocationFields({
  latStr,
  lonStr,
  addressDir,
  onLatitudeChange,
  onLongitudeChange,
  onAddressChange,
  onStartPickFromMap,
  onUseGps,
}: PlaceLocationFieldsProps) {
  return (
    <>
      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="text-[11px] font-medium text-slate-400">
            Ubicación en Santa Cruz
          </label>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onStartPickFromMap}
              className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] text-emerald-300 flex items-center gap-1 transition"
            >
              <Crosshair className="w-3 h-3" />
              <span>Tocar mapa</span>
            </button>
            <button
              type="button"
              onClick={onUseGps}
              className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] text-sky-300 flex items-center gap-1 transition"
            >
              <Navigation className="w-3 h-3" />
              <span>GPS</span>
            </button>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            value={latStr}
            onChange={(e) => onLatitudeChange(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono tabular-nums text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[40px]"
            aria-label="Latitud"
          />
          <input
            type="text"
            value={lonStr}
            onChange={(e) => onLongitudeChange(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono tabular-nums text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[40px]"
            aria-label="Longitud"
          />
        </div>
      </div>
      <div>
        <label className="block text-[11px] font-medium text-slate-400 mb-1">
          Dirección o referencia (opcional)
        </label>
        <input
          type="text"
          value={addressDir}
          onChange={(e) => onAddressChange(e.target.value)}
          placeholder="Ej. Av. Cristo Redentor entre 3er y 4to anillo"
          className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[40px]"
        />
      </div>
    </>
  );
}

export function PlaceVisibilityOptions({
  visibility,
  onChange,
}: {
  visibility: 'private' | 'public_pending';
  onChange: (value: 'private' | 'public_pending') => void;
}) {
  return (
    <div>
      <label className="block text-[11px] font-medium text-slate-400 mb-1">
        Visibilidad
      </label>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onChange('private')}
          aria-pressed={visibility === 'private'}
          className={`p-2.5 rounded-xl border text-left transition ${
            visibility === 'private'
              ? 'bg-emerald-950/50 border-emerald-500 text-emerald-200'
              : 'bg-slate-800/60 border-slate-700 text-slate-300'
          }`}
        >
          <div className="flex items-center gap-1.5 text-xs font-semibold">
            <Lock className="w-3.5 h-3.5 text-emerald-400" />
            <span>Privado</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">
            Visible solo para tu cuenta
          </p>
        </button>
        <button
          type="button"
          onClick={() => onChange('public_pending')}
          aria-pressed={visibility === 'public_pending'}
          className={`p-2.5 rounded-xl border text-left transition ${
            visibility === 'public_pending'
              ? 'bg-emerald-950/50 border-emerald-500 text-emerald-200'
              : 'bg-slate-800/60 border-slate-700 text-slate-300'
          }`}
        >
          <div className="flex items-center gap-1.5 text-xs font-semibold">
            <Globe className="w-3.5 h-3.5 text-sky-400" />
            <span>Proponer público</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">
            Pasa a revisión de moderador
          </p>
        </button>
      </div>
    </div>
  );
}
