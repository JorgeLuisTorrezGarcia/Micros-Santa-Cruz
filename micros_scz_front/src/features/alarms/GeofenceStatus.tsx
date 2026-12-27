import { type Coordinates, formatDistance } from '../../domain/geo.ts';
import type { GeofenceAlarmConfig } from './alarm.ts';
import { BellRing, Play, RotateCcw, Sparkles } from 'lucide-react';

export function GeofenceAlarmStatus({ alarmConfig, isSimulating, onTestSoundAndVibe, onSimulateApproach }: {
  alarmConfig: GeofenceAlarmConfig;
  isSimulating: boolean;
  onTestSoundAndVibe: () => void;
  onSimulateApproach: () => void;
}) {
  return (
    <>
          {/* Live Status or Simulation Box */}
          <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Estado del GPS:</span>
              <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                {alarmConfig.isActive ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping inline-block" />
                    <span className="text-emerald-400">Rastreando en vivo</span>
                  </>
                ) : (
                  <span className="text-slate-400">Alarma en espera</span>
                )}
              </span>
            </div>

            {alarmConfig.isActive && alarmConfig.currentDistanceMeters !== null && (
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Distancia actual al destino:</span>
                  <span className="font-bold text-amber-300 text-sm">
                    {formatDistance(alarmConfig.currentDistanceMeters)}
                  </span>
                </div>
                {/* Progress bar to threshold */}
                <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 to-amber-400 transition-all duration-300"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(
                          10,
                          (1 - alarmConfig.currentDistanceMeters / 1000) * 100
                        )
                      )}%`,
                    }}
                  />
                </div>
              </div>
            )}

            {/* Test & Simulation Buttons */}
            <div className="flex items-center gap-2 pt-1 border-t border-slate-800 text-xs">
              <button
                type="button"
                onClick={onTestSoundAndVibe}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition flex items-center gap-1.5"
                title="Probar sonido de alarma y vibración"
              >
                <Play className="w-3 h-3 text-amber-400" />
                <span>Probar tono</span>
              </button>

              <button
                type="button"
                onClick={onSimulateApproach}
                className={`px-2.5 py-1 rounded-lg transition flex items-center gap-1.5 border ml-auto ${
                  isSimulating
                    ? 'bg-rose-950/80 border-rose-700 text-rose-300 animate-pulse'
                    : 'bg-indigo-950/80 border-indigo-700/70 text-indigo-200 hover:bg-indigo-900'
                }`}
                title="Simula que el micro va avanzando hacia el destino para probar la alarma sin moverte"
              >
                <Sparkles className="w-3 h-3 text-indigo-400" />
                <span>{isSimulating ? 'Detener Simulación' : 'Simular Acercamiento'}</span>
              </button>
            </div>
          </div>
    </>
  );
}

export function GeofenceFooter({ alarmConfig, onClose, onDeactivateAlarm, targetCoords, selectedThreshold, onActivate }: {
  alarmConfig: GeofenceAlarmConfig;
  onClose: () => void;
  onDeactivateAlarm: () => void;
  targetCoords: Coordinates | null;
  selectedThreshold: number;
  onActivate: () => void;
}) {
  return (
    <>
        {/* Footer actions */}
        <div className="p-4 bg-slate-900/90 border-t border-slate-800 flex items-center justify-between gap-3">
          {alarmConfig.isActive ? (
            <>
              <button
                type="button"
                onClick={onDeactivateAlarm}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-rose-300 border border-rose-900/40 text-xs font-semibold transition flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Desactivar Alarma</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition"
              >
                Mantener Activa y Cerrar
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition"
              >
                Cancelar
              </button>

              <button
                type="button"
                disabled={!targetCoords}
                onClick={onActivate}
                className={`flex-1 py-2 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shadow-lg ${
                  targetCoords
                    ? 'bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-slate-950 ring-2 ring-amber-400/40'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                <BellRing className="w-4 h-4" />
                <span>Activar Alarma de Bajada ({selectedThreshold} m)</span>
              </button>
            </>
          )}
        </div>
    </>
  );
}
