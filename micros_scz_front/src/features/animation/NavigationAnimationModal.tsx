import type { TripOption } from '../../domain/transit.ts';
import { MAP_STYLES } from '../../shared/map/map-styles.ts';
import React, { useState, useMemo } from 'react';
import { Film, CheckCircle2 } from 'lucide-react';
import {
  RouteAnimationTrajectory,
  type AnimationSample,
  type CameraChoreographyId,
} from './animation-trajectory.ts';
import { NavigationMapCanvas } from './NavigationMapCanvas.tsx';
import type { VideoAspectRatio, VideoQuality } from './navigation-video-recorder.ts';
import { SocialSupportLinks } from '../../shared/ui/SocialSupportLinks.tsx';
import { AnimationHeader } from './AnimationHeader.tsx';
import { PlaybackHud, CameraChoreographySelector } from './PlaybackHud.tsx';
import { usePlayback } from './usePlayback.ts';
import { useVideoExport } from './useVideoExport.ts';

interface NavigationAnimationModalProps {
  onClose: () => void;
  trip: TripOption;
}

export const NavigationAnimationModal: React.FC<NavigationAnimationModalProps> = ({
  onClose,
  trip,
}) => {
  // Config
  const [aspectRatio, setAspectRatio] = useState<VideoAspectRatio>('9:16');
  const [mapStyleKey, setMapStyleKey] = useState<'liberty' | 'dark' | 'bright'>('liberty');
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0);
  const [videoQuality, setVideoQuality] = useState<VideoQuality>('1080p');
  const [cameraChoreography, setCameraChoreography] =
    useState<CameraChoreographyId>('cinematic');
  const mapStyleUrl = MAP_STYLES[mapStyleKey].url;

  // Trajectory generator
  const trajectory = useMemo(() => {
    return new RouteAnimationTrajectory(trip, 14); // 14 seconds ideal duration
  }, [trip]);

  const { isRecording, recordProgress, toastNotification, canvasHandleRef, exportVideo } =
    useVideoExport(trip, trajectory, aspectRatio, videoQuality, cameraChoreography);
  const { progress, isPlaying, setIsPlaying, handleTogglePlay, handleRestart, handleSeek } =
    usePlayback(trajectory, playbackSpeed, isRecording);

  // Current sample based on progress
  const currentSample = useMemo<AnimationSample | null>(() => {
    if (!trajectory?.isValid) return null;
    return trajectory.sampleAtProgress(progress, cameraChoreography);
  }, [trajectory, progress, cameraChoreography]);

  const handleExportVideo = () => {
    setIsPlaying(false);
    void exportVideo();
  };

  if (!trajectory?.isValid || !currentSample) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="animation-route-error-title"
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md"
      >
        <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 text-center shadow-2xl">
          <h2 id="animation-route-error-title" className="text-lg font-bold text-slate-100">
            No pudimos preparar la animación
          </h2>
          <p className="mt-2 text-sm text-slate-300">
            No encontramos un recorrido completo para animar. Elige otra ruta o vuelve a intentarlo.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="mt-5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500"
          >
            Volver
          </button>
        </div>
      </div>
    );
  }

  const currentSeconds = Math.round(progress * (trajectory?.totalDurationSeconds || 14));
  const totalSeconds = trajectory?.totalDurationSeconds || 14;
  const formatTime = (s: number) =>
    `00:${s.toString().padStart(2, '0')}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-5xl h-[92vh] max-h-[880px] bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        <AnimationHeader
        trip={trip}
        aspectRatio={aspectRatio}
        setAspectRatio={setAspectRatio}
        videoQuality={videoQuality}
        setVideoQuality={setVideoQuality}
        mapStyleKey={mapStyleKey}
        setMapStyleKey={setMapStyleKey}
        isRecording={isRecording}
        onExportVideo={handleExportVideo}
        onClose={onClose}
      />
      <CameraChoreographySelector
        value={cameraChoreography}
        onChange={setCameraChoreography}
      />

      {/* Center Canvas Stage Area */}
        <div className="relative flex-1 w-full bg-slate-950/80 flex items-center justify-center p-2 sm:p-4 overflow-hidden">
          {/* Toast Notification Banner */}
          {toastNotification && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-emerald-950/95 border border-emerald-500/80 text-emerald-200 text-xs font-semibold shadow-2xl flex items-center gap-2 max-w-[90%] text-center animate-fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-none" />
              <span>{toastNotification}</span>
            </div>
          )}

          {/* Framed Viewport (9:16 or 16:9) */}
          <div
            className={`relative rounded-2xl overflow-hidden border border-slate-700/80 shadow-2xl transition-all duration-300 ${
              aspectRatio === '9:16'
                ? 'w-auto h-full max-h-[640px] aspect-[9/16]'
                : 'w-full max-w-[840px] aspect-[16/9]'
            }`}
          >
            <NavigationMapCanvas
              ref={canvasHandleRef}
              trip={trip}
              sample={currentSample}
              mapStyleUrl={mapStyleUrl}
              watermarkText="SIMU"
            />
          </div>

          {/* Exporting Progress Overlay */}
          {isRecording && (
            <div className="absolute inset-0 z-40 bg-slate-950/92 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center animate-fade-in">
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center mb-4">
                <Film className="w-8 h-8 text-emerald-400 animate-pulse" />
              </div>
              <h4 className="text-lg font-bold text-slate-100 mb-1">
                Generando Video MP4 ({videoQuality})
              </h4>
              <p className="text-xs text-slate-400 max-w-sm mb-4">
                Estamos preparando tu recorrido para compartir. Esto puede tardar un momento.
              </p>

              <div className="w-full max-w-xs bg-slate-800 rounded-full h-2.5 overflow-hidden border border-slate-700 mb-2">
                <div
                  className="bg-emerald-500 h-2.5 transition-all duration-150 rounded-full"
                  style={{ width: `${recordProgress}%` }}
                />
              </div>
              <div className="flex items-center justify-between w-full max-w-xs text-[11px] text-slate-400 font-mono">
                <span>Preparando video...</span>
                <span>{recordProgress}%</span>
              </div>
            </div>
          )}
        </div>

        <PlaybackHud
        isPlaying={isPlaying}
        onTogglePlay={handleTogglePlay}
        onRestart={handleRestart}
        currentSeconds={currentSeconds}
        totalSeconds={totalSeconds}
        formatTime={formatTime}
        progress={progress}
        onSeek={handleSeek}
        playbackSpeed={playbackSpeed}
        setPlaybackSpeed={setPlaybackSpeed}
      />
      <div className="flex-none px-3 pb-3 bg-slate-900/95 border-t border-slate-800">
        <SocialSupportLinks compact />
      </div>
      </div>
    </div>
  );
};
