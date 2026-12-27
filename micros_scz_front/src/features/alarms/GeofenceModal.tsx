import type { Coordinates } from '../../domain/geo.ts';
import type { GeofenceAlarmConfig } from './alarm.ts';
import React, { useState } from 'react';
import { BellRing, X } from 'lucide-react';
import { playChimeBeep, triggerVibration } from './audioAlarm.ts';
import {
  GeofenceTargetSummary,
  GeofenceThresholdSelector,
  GeofenceSoundControls,
} from './GeofenceSettings.tsx';
import { GeofenceAlarmStatus, GeofenceFooter } from './GeofenceStatus.tsx';

interface GeofenceModalProps {
  isOpen: boolean;
  onClose: () => void;
  alarmConfig: GeofenceAlarmConfig;
  pointB: Coordinates | null;
  pointBAddress: string;
  pointP: Coordinates | null;
  onActivateAlarm: (targetCoords: Coordinates, targetName: string, threshold: number, sound: boolean, vibrate: boolean) => void;
  onDeactivateAlarm: () => void;
  onSimulateApproach: () => void;
  isSimulating: boolean;
}

export const GeofenceModal: React.FC<GeofenceModalProps> = ({
  isOpen,
  onClose,
  alarmConfig,
  pointB,
  pointBAddress,
  pointP,
  onActivateAlarm,
  onDeactivateAlarm,
  onSimulateApproach,
  isSimulating,
}) => {
  const [selectedThreshold, setSelectedThreshold] = useState<number>(
    alarmConfig.thresholdMeters || 200
  );
  const [enableSound, setEnableSound] = useState<boolean>(alarmConfig.soundEnabled);
  const [enableVibrate, setEnableVibrate] = useState<boolean>(alarmConfig.vibrateEnabled);

  // Fallback target: either current alarm target, or Point B, or Point P
  const targetCoords: Coordinates | null =
    alarmConfig.targetCoords || pointB || pointP || null;

  const targetName: string =
    alarmConfig.targetName ||
    (pointB
      ? pointBAddress || 'Punto B (Destino)'
      : pointP
      ? 'Punto seleccionado en mapa'
      : 'Destino no seleccionado');

  if (!isOpen) return null;

  const handleTestSoundAndVibe = () => {
    playChimeBeep();
    triggerVibration([300, 150, 300, 150, 500]);
  };

  const handleActivate = () => {
    if (!targetCoords) return;
    onActivateAlarm(targetCoords, targetName, selectedThreshold, enableSound, enableVibrate);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-amber-950/80 via-slate-900 to-slate-900 border-b border-amber-500/20 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
              <BellRing className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h2 className="font-bold text-base text-slate-100 flex items-center gap-1.5">
                Alerta de Bajada por GPS
              </h2>
              <p className="text-xs text-amber-300/80">
                Avísame cuando esté cerca de mi destino
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto space-y-4 text-sm text-slate-300">
          <p className="text-xs leading-relaxed text-amber-200">
            Verifica el destino y mantente atento. El GPS impreciso, el ahorro de batería o
            la pantalla bloqueada pueden retrasar o impedir el aviso.
          </p>
          <GeofenceTargetSummary targetName={targetName} targetCoords={targetCoords} />

          <GeofenceThresholdSelector
            selectedThreshold={selectedThreshold}
            onChange={setSelectedThreshold}
          />

          <GeofenceSoundControls
            enableSound={enableSound}
            setEnableSound={setEnableSound}
            enableVibrate={enableVibrate}
            setEnableVibrate={setEnableVibrate}
          />

          <GeofenceAlarmStatus
            alarmConfig={alarmConfig}
            isSimulating={isSimulating}
            onTestSoundAndVibe={handleTestSoundAndVibe}
            onSimulateApproach={onSimulateApproach}
          />
        </div>

        <GeofenceFooter
          alarmConfig={alarmConfig}
          onClose={onClose}
          onDeactivateAlarm={onDeactivateAlarm}
          targetCoords={targetCoords}
          selectedThreshold={selectedThreshold}
          onActivate={handleActivate}
        />
      </div>
    </div>
  );
};
