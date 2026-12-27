import type { Coordinates } from '../../domain/geo.ts';

export interface GeofenceAlarmConfig {
  isActive: boolean;
  targetCoords: Coordinates | null;
  targetName: string;
  thresholdMeters: number; // 100, 200, 300
  soundEnabled: boolean;
  vibrateEnabled: boolean;
  isTriggered: boolean;
  currentDistanceMeters: number | null;
  currentAccuracyMeters: number | null;
}
