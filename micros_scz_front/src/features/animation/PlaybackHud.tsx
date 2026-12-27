import React from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { CAMERA_CHOREOGRAPHIES, type CameraChoreographyId } from './animation-trajectory.ts';

interface PlaybackHudProps {
  isPlaying: boolean;
  onTogglePlay: () => void;
  onRestart: () => void;
  currentSeconds: number;
  totalSeconds: number;
  formatTime: (seconds: number) => string;
  progress: number;
  onSeek: (value: number) => void;
  playbackSpeed: number;
  setPlaybackSpeed: React.Dispatch<React.SetStateAction<number>>;
}

export function PlaybackHud(props: PlaybackHudProps) {
  const { isPlaying, onTogglePlay, onRestart, currentSeconds, totalSeconds, formatTime, progress, onSeek, playbackSpeed, setPlaybackSpeed } = props;
  return (
    <>
      {/* Bottom Playback HUD Bar */}
        <div className="flex-none p-3 border-t border-slate-800 bg-slate-900/95 flex flex-col sm:flex-row items-center gap-3">
          {/* Controls: Play, Restart */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onTogglePlay}
              className="w-9 h-9 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold flex items-center justify-center shadow-md transition active:scale-95"
              title={isPlaying ? 'Pausar' : 'Reproducir'}
            >
              {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition"
              title="Reiniciar animación"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          {/* Timeline Scrubber Slider */}
          <div className="flex-1 flex items-center gap-3 w-full">
            <span className="text-xs font-mono text-slate-400 flex-none">
              {formatTime(currentSeconds)}
            </span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.002}
              value={progress}
              onChange={(e) => onSeek(parseFloat(e.target.value))}
              className="flex-1 h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-500"
            />
            <span className="text-xs font-mono text-slate-400 flex-none">
              {formatTime(totalSeconds)}
            </span>
          </div>

          {/* Speed Selector */}
          <div className="flex items-center gap-1 flex-none">
            {[1.0, 1.5, 2.0].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setPlaybackSpeed(s)}
                className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition ${
                  playbackSpeed === s
                    ? 'bg-slate-700 text-emerald-400 border-emerald-500/50'
                    : 'bg-slate-800 text-slate-400 border-slate-700/60 hover:text-white'
                }`}
              >
                {s}x
              </button>
            ))}
          </div>
        </div>
    </>
  );
}

interface CameraChoreographySelectorProps {
  value: CameraChoreographyId;
  onChange: (value: CameraChoreographyId) => void;
}

export function CameraChoreographySelector({
  value,
  onChange,
}: CameraChoreographySelectorProps) {
  return (
    <div className="flex-none flex items-center gap-2 px-3 py-2 border-b border-slate-800 bg-slate-900/80 overflow-x-auto">
      <span className="text-[11px] font-semibold text-slate-400 shrink-0">
        Cámara
      </span>
      <div
        role="group"
        aria-label="Coreografía de cámara"
        className="flex items-center gap-1.5"
      >
        {CAMERA_CHOREOGRAPHIES.map((choreography) => (
          <button
            key={choreography.id}
            type="button"
            aria-pressed={value === choreography.id}
            onClick={() => onChange(choreography.id)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap border transition ${
              value === choreography.id
                ? 'bg-emerald-600 text-white border-emerald-400/70'
                : 'bg-slate-800 text-slate-300 border-slate-700 hover:text-white'
            }`}
          >
            {choreography.label}
          </button>
        ))}
      </div>
    </div>
  );
}
