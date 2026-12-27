import type { TripOption } from '../../domain/transit.ts';
import { useLatestRequest } from '../../shared/hooks/useLatestRequest.ts';
import { useState, useEffect, useRef } from 'react';
import { RouteAnimationTrajectory, type CameraChoreographyId } from './animation-trajectory.ts';
import type { NavigationMapCanvasHandle } from './NavigationMapCanvas.tsx';
import {
  recordNavigationCanvasVideo,
  downloadVideoBlob,
  getVideoDimensions,
  type VideoAspectRatio,
  type VideoQuality,
} from './navigation-video-recorder.ts';

export function useVideoExport(
  trip: TripOption,
  trajectory: RouteAnimationTrajectory,
  aspectRatio: VideoAspectRatio,
  videoQuality: VideoQuality,
  cameraChoreography: CameraChoreographyId
) {
  const [isRecording, setIsRecording] = useState(false);
  const [recordProgress, setRecordProgress] = useState(0);
  const [toastNotification, setToastNotification] = useState<string | null>(null);
  const canvasHandleRef = useRef<NavigationMapCanvasHandle | null>(null);
  const currentFractionRef = useRef(0);
  const [beginExport] = useLatestRequest();

  useEffect(() => {
    if (!toastNotification) return;
    const timeout = setTimeout(() => setToastNotification(null), 5000);
    return () => clearTimeout(timeout);
  }, [toastNotification]);

  // Export video
  const exportVideo = async () => {
    const canvasHandle = canvasHandleRef.current;
    if (!canvasHandle || !trajectory?.isValid) return;

    if (isRecording) return;
    const signal = beginExport();
    setToastNotification(null);
    setIsRecording(true);
    setRecordProgress(0);

    try {
      const { width, height } = getVideoDimensions(videoQuality, aspectRatio);
      const canvas = await canvasHandle.prepareExport(
        width,
        height,
        (fraction) => trajectory.sampleAtProgress(fraction, cameraChoreography),
        signal
      );
      signal.throwIfAborted();
      const lineName = trip?.legs[0]?.routeLabel?.replace(/\s+/g, '-').toLowerCase() || 'micro';

      const result = await recordNavigationCanvasVideo({
        canvas,
        durationSeconds: trajectory.totalDurationSeconds,
        fps: 30,
        signal,
        quality: videoQuality,
        aspectRatio,
        onProgress: (_curr, _total, pct) => {
          if (signal.aborted) return;
          setRecordProgress(pct);
        },
        onFrameStep: async (fraction) => {
          currentFractionRef.current = fraction;
          await canvasHandle.seek(fraction, signal);
        },
        getOverlayData: () => {
          const sample = trajectory.sampleAtProgress(
            currentFractionRef.current,
            cameraChoreography
          );
          return {
            lineLabel: sample.lineLabel,
            lineColor: sample.lineColor,
            instruction: sample.instruction,
            watermarkText: 'SIMU',
            bearingDeg: sample.bearing,
          };
        },
      });

      signal.throwIfAborted();
      const finalFilename = `recorrido-scz-${lineName}.${result.format}`;
      downloadVideoBlob(result.blob, finalFilename);

      setToastNotification(
        result.isWhatsAppReady
          ? '¡Tu video está listo para compartir por WhatsApp, CapCut, TikTok e Instagram!'
          : '¡Tu video se descargó y está listo para compartir!'
      );
    } catch (err) {
      if (signal.aborted) return;
      console.error('Error al exportar video:', err);
      setToastNotification('No pudimos crear el video. Inténtalo nuevamente.');
    } finally {
      canvasHandle.finishExport();
      if (!signal.aborted) setIsRecording(false);
    }
  };

  return { isRecording, recordProgress, toastNotification, canvasHandleRef, exportVideo };
}
