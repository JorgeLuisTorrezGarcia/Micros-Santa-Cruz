import type { Coordinates } from '../../domain/geo.ts';
import React from 'react';
import { Volume2, VolumeX, Smartphone, Navigation, AlertCircle } from 'lucide-react';

export function GeofenceTargetSummary({ targetName, targetCoords }: { targetName: string; targetCoords: Coordinates | null }) {
  return (
    <>
          {/* Target destination banner */}
          <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700 space-y-1">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
              Punto de Destino / Bajada
            </span>
            <div className="flex items-center gap-2">
              <Navigation className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="font-semibold text-slate-100 text-sm truncate">
                {targetName}
              </span>
            </div>
            {targetCoords ? (
              <p className="text-[11px] text-slate-400">
                Coordenadas: {targetCoords[1].toFixed(5)}, {targetCoords[0].toFixed(5)}
              </p>
            ) : (
              <p className="text-[11px] text-amber-400 flex items-center gap-1 mt-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                Fija el Punto B en el mapa o selecciona un Lugar para activar la alarma.
              </p>
            )}
          </div>
    </>
  );
}

export function GeofenceThresholdSelector({ selectedThreshold, onChange }: { selectedThreshold: number; onChange: (value: number) => void }) {
  return (
    <>
          {/* Distance threshold selector: 100m, 200m, 300m */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300 block">
              Distancia de aviso antes de llegar:
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: 100, label: '100 m', desc: '~1 cuadra antes' },
                { value: 200, label: '200 m', desc: '~2 cuadras (Recomendado)', popular: true },
                { value: 300, label: '300 m', desc: '~3 cuadras antes' },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChange(opt.value)}
                  className={`p-2.5 rounded-xl border text-center transition flex flex-col items-center justify-center relative ${
                    selectedThreshold === opt.value
                      ? 'bg-amber-950/70 border-amber-500 text-amber-200 ring-2 ring-amber-500/40 shadow-md'
                      : 'bg-slate-800/60 border-slate-700/80 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {opt.popular && (
                    <span className="absolute -top-2 px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-amber-500 text-slate-950">
                      Ideal
                    </span>
                  )}
                  <span className="font-bold text-sm">{opt.label}</span>
                  <span className="text-[10px] text-slate-400 mt-0.5 leading-tight">
                    {opt.desc}
                  </span>
                </button>
              ))}
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Ideal si viajas de noche o no conoces la zona. Te avisará a tiempo para tocar el timbre del micro.
            </p>
          </div>
    </>
  );
}

export function GeofenceSoundControls({ enableSound, setEnableSound, enableVibrate, setEnableVibrate }: {
  enableSound: boolean;
  setEnableSound: React.Dispatch<React.SetStateAction<boolean>>;
  enableVibrate: boolean;
  setEnableVibrate: React.Dispatch<React.SetStateAction<boolean>>;
}) {
  return (
    <>
          {/* Sound & Vibration toggles */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => setEnableSound(!enableSound)}
              className={`p-2.5 rounded-xl border flex items-center gap-2.5 transition text-left ${
                enableSound
                  ? 'bg-slate-800 border-amber-500/60 text-slate-100'
                  : 'bg-slate-800/40 border-slate-700/70 text-slate-400'
              }`}
            >
              {enableSound ? (
                <Volume2 className="w-4 h-4 text-amber-400 shrink-0" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-500 shrink-0" />
              )}
              <div className="min-w-0">
                <p className="text-xs font-semibold truncate">Sonido alarma</p>
                <p className="text-[10px] text-slate-400">
                  {enableSound ? 'Activado' : 'Silencio'}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setEnableVibrate(!enableVibrate)}
              className={`p-2.5 rounded-xl border flex items-center gap-2.5 transition text-left ${
                enableVibrate
                  ? 'bg-slate-800 border-amber-500/60 text-slate-100'
                  : 'bg-slate-800/40 border-slate-700/70 text-slate-400'
              }`}
            >
              <Smartphone className={`w-4 h-4 shrink-0 ${enableVibrate ? 'text-amber-400' : 'text-slate-500'}`} />
              <div className="min-w-0">
                <p className="text-xs font-semibold truncate">Vibración</p>
                <p className="text-[10px] text-slate-400">
                  {enableVibrate ? 'Activada' : 'Desactivada'}
                </p>
              </div>
            </button>
          </div>
    </>
  );
}
