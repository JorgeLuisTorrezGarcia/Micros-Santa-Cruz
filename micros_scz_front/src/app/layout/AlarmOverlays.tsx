import { GeofenceModal } from '../../features/alarms/GeofenceModal.tsx';
import { GeofenceTriggerModal } from '../../features/alarms/GeofenceTriggerModal.tsx';
import { GeofenceActiveBanner } from '../../features/alarms/GeofenceActiveBanner.tsx';
import { useController } from '../ControllerContext.ts';

export function AlarmOverlays() {
  const {
    planner: { pointP, pointB, pointBAddress },
    alarm: {
      alarmConfig, isGeofenceModalOpen, setIsGeofenceModalOpen, isSimulatingApproach,
      handleActivateGeofence, handleDeactivateGeofence, handleSimulateApproach, handleStopAlarm,
      handleMuteSound, isSoundMuted,
    },
  } = useController();

  return (
    <>
      {/* Active Geofence Floating Banner */}
      <GeofenceActiveBanner
        alarmConfig={alarmConfig}
        onOpenModal={() => setIsGeofenceModalOpen(true)}
        onCancelAlarm={handleDeactivateGeofence}
      />

      {/* Geofence Configuration & Status Modal */}
      <GeofenceModal
        isOpen={isGeofenceModalOpen}
        onClose={() => setIsGeofenceModalOpen(false)}
        alarmConfig={alarmConfig}
        pointB={pointB}
        pointBAddress={pointBAddress}
        pointP={pointP}
        onActivateAlarm={handleActivateGeofence}
        onDeactivateAlarm={handleDeactivateGeofence}
        onSimulateApproach={handleSimulateApproach}
        isSimulating={isSimulatingApproach}
      />

      {/* High Urgency Arrival Alarm Trigger Modal */}
      <GeofenceTriggerModal
        isOpen={alarmConfig.isTriggered}
        targetName={alarmConfig.targetName}
        currentDistanceMeters={alarmConfig.currentDistanceMeters}
        thresholdMeters={alarmConfig.thresholdMeters}
        onStopAlarm={handleStopAlarm}
        onMuteSound={handleMuteSound}
        isSoundMuted={isSoundMuted}
      />
    </>
  );
}
