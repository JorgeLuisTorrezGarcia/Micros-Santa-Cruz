import { useEffect, useRef, useState } from 'react';
import { type Coordinates, haversineDistance } from '../../domain/geo.ts';
import type { ShowToast } from '../../shared/hooks/useToast.ts';
import type { GeofenceAlarmConfig } from './alarm.ts';
import { startAlarmLoop, stopAlarmLoop } from './audioAlarm.ts';

interface GeofenceOptions {
  pointB: Coordinates | null;
  pointBAddress: string;
  pointP: Coordinates | null;
  showToast: ShowToast;
}

export function useGeofence({ pointB, pointBAddress, pointP, showToast }: GeofenceOptions) {
  // Geofence / Proximity Drop-off Alarm state
  const [alarmConfig, setAlarmConfig] = useState<GeofenceAlarmConfig>({
    isActive: false,
    targetCoords: null,
    targetName: '',
    thresholdMeters: 200,
    soundEnabled: true,
    vibrateEnabled: true,
    isTriggered: false,
    currentDistanceMeters: null,
    currentAccuracyMeters: null,
  });
  const [isGeofenceModalOpen, setIsGeofenceModalOpen] = useState<boolean>(false);
  const [isSoundMuted, setIsSoundMuted] = useState<boolean>(false);
  const [isSimulatingApproach, setIsSimulatingApproach] = useState<boolean>(false);
  const simulationIntervalRef = useRef<number | null>(null);
  const watchPositionIdRef = useRef<number | null>(null);

  // GPS watcher for Geofence Proximity Alarm
  useEffect(() => {
    if (!alarmConfig.isActive || isSimulatingApproach || !alarmConfig.targetCoords) {
      if (watchPositionIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchPositionIdRef.current);
        watchPositionIdRef.current = null;
      }
      return;
    }

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      showToast('Este dispositivo no permite compartir tu ubicación; la alarma no podrá seguir tu recorrido.');
      return;
    }

    const [tLon, tLat] = alarmConfig.targetCoords;

    const id = navigator.geolocation.watchPosition(
      (pos) => {
        const uLon = pos.coords.longitude;
        const uLat = pos.coords.latitude;
        const dist = Math.round(haversineDistance(uLon, uLat, tLon, tLat));

        setAlarmConfig((prev) => {
          const shouldTrigger = !prev.isTriggered && dist <= prev.thresholdMeters;
          return {
            ...prev,
            currentDistanceMeters: dist,
            currentAccuracyMeters: Math.round(pos.coords.accuracy),
            isTriggered: prev.isTriggered || shouldTrigger,
          };
        });
      },
      (err) => {
        console.warn('Geolocation watch error:', err);
      },
      {
        enableHighAccuracy: true,
        maximumAge: 3000,
        timeout: 10000,
      }
    );

    watchPositionIdRef.current = id;

    return () => {
      if (watchPositionIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchPositionIdRef.current);
        watchPositionIdRef.current = null;
      }
    };
  }, [alarmConfig.isActive, isSimulatingApproach, alarmConfig.targetCoords, showToast]);

  useEffect(() => {
    if (!alarmConfig.isTriggered) return;
    if (simulationIntervalRef.current !== null) {
      clearInterval(simulationIntervalRef.current);
      simulationIntervalRef.current = null;
      setIsSimulatingApproach(false);
    }
    if (!isSoundMuted) startAlarmLoop(alarmConfig.soundEnabled, alarmConfig.vibrateEnabled);
    return () => stopAlarmLoop();
  }, [alarmConfig.isTriggered, alarmConfig.soundEnabled, alarmConfig.vibrateEnabled, isSoundMuted]);

  // Clean up alarm sound & vibrations on unmount
  useEffect(() => {
    return () => {
      stopAlarmLoop();
      if (simulationIntervalRef.current) {
        clearInterval(simulationIntervalRef.current);
      }
    };
  }, []);

  const handleActivateGeofence = (
    targetCoords: Coordinates,
    targetName: string,
    threshold: number,
    sound: boolean,
    vibrate: boolean
  ) => {
    stopAlarmLoop();
    if (simulationIntervalRef.current) {
      clearInterval(simulationIntervalRef.current);
      simulationIntervalRef.current = null;
    }
    setIsSimulatingApproach(false);

    setAlarmConfig({
      isActive: true,
      targetCoords,
      targetName,
      thresholdMeters: threshold,
      soundEnabled: sound,
      vibrateEnabled: vibrate,
      isTriggered: false,
      currentDistanceMeters: null,
      currentAccuracyMeters: null,
    });
    setIsSoundMuted(false);
    showToast(`🔔 Alarma activada: te avisará a ${threshold} m de ${targetName}`);
  };

  const dismissAlarm = (message: string) => {
    stopAlarmLoop();
    if (simulationIntervalRef.current) {
      clearInterval(simulationIntervalRef.current);
      simulationIntervalRef.current = null;
    }
    setIsSimulatingApproach(false);
    setAlarmConfig(prev => ({ ...prev, isActive: false, isTriggered: false }));
    showToast(message);
  };

  const handleDeactivateGeofence = () => dismissAlarm('Alarma de bajada cancelada');
  const handleStopAlarm = () => dismissAlarm('¡Llegada confirmada! Alarma detenida.');

  const handleMuteSound = () => {
    stopAlarmLoop();
    setIsSoundMuted(true);
    showToast('Sonido silenciado');
  };

  const handleOpenGeofenceForTarget = (coords: Coordinates, name: string) => {
    setAlarmConfig((prev) => ({
      ...prev,
      targetCoords: coords,
      targetName: name,
    }));
    setIsGeofenceModalOpen(true);
  };

  const handleSimulateApproach = () => {
    if (isSimulatingApproach) {
      if (simulationIntervalRef.current) {
        clearInterval(simulationIntervalRef.current);
        simulationIntervalRef.current = null;
      }
      setIsSimulatingApproach(false);
      showToast('Simulación detenida');
      return;
    }

    const target = alarmConfig.targetCoords || pointB || pointP || [-63.1821, -17.7833];
    const name =
      alarmConfig.targetName ||
      (pointB ? pointBAddress || 'Punto B (Destino)' : 'Destino en Santa Cruz');
    const threshold = alarmConfig.thresholdMeters || 200;

    setIsSoundMuted(false);
    setIsSimulatingApproach(true);
    setAlarmConfig((prev) => ({
      ...prev,
      isActive: true,
      targetCoords: target,
      targetName: name,
      thresholdMeters: threshold,
      isTriggered: false,
      currentDistanceMeters: 550,
    }));
    showToast('Simulando avance en micro hacia el destino...');

    let currentDist = 550;
    simulationIntervalRef.current = window.setInterval(() => {
      currentDist -= 90;
      if (currentDist <= 40) currentDist = 40;

      const distance = currentDist;
      setAlarmConfig((prev) => {
        const triggered = !prev.isTriggered && distance <= prev.thresholdMeters;
        return {
          ...prev,
          currentDistanceMeters: distance,
          isTriggered: prev.isTriggered || triggered,
        };
      });
    }, 1200);
  };

  return {
    alarmConfig, isGeofenceModalOpen, setIsGeofenceModalOpen, isSimulatingApproach,
    handleActivateGeofence, handleDeactivateGeofence, handleSimulateApproach, handleStopAlarm,
    handleMuteSound, isSoundMuted, handleOpenGeofenceForTarget,
  };
}
