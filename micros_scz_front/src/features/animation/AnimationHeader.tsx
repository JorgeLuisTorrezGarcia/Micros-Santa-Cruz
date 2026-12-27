import type { TripOption } from '../../domain/transit.ts';
import React from 'react';
import { X, Download, Film, Smartphone, Monitor } from 'lucide-react';
import type { VideoAspectRatio, VideoQuality } from './navigation-video-recorder.ts';

interface AnimationHeaderProps {
  trip: TripOption;
  aspectRatio: VideoAspectRatio;
  setAspectRatio: React.Dispatch<React.SetStateAction<VideoAspectRatio>>;
  videoQuality: VideoQuality;
  setVideoQuality: React.Dispatch<React.SetStateAction<VideoQuality>>;
  mapStyleKey: 'liberty' | 'dark' | 'bright';
  setMapStyleKey: React.Dispatch<React.SetStateAction<'liberty' | 'dark' | 'bright'>>;
  isRecording: boolean;
  onExportVideo: () => void;
  onClose: () => void;
}

export function AnimationHeader(props: AnimationHeaderProps) {
  const { trip, aspectRatio, setAspectRatio, videoQuality, setVideoQuality, mapStyleKey, setMapStyleKey, isRecording, onExportVideo, onClose } = props;
  return (
    <>
      {/* Top Header */}
        <div className="flex-none px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-3 bg-slate-900/90">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-slate-950 shadow-md shadow-emerald-500/20 shrink-0">
              <Film className="w-4 h-4 text-slate-950" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-sm text-slate-100 flex items-center gap-2 truncate">
                <span>Animación 3D de Navegación</span>
                <span className="hidden sm:inline-block px-2 py-0.2 rounded text-[10px] font-semibold bg-emerald-950 text-emerald-300 border border-emerald-700/60">
                  Listo para CapCut
                </span>
              </h3>
              <p className="text-xs text-slate-400 truncate">
                {trip.summary} · {trip.steps.length} etapas
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Aspect Ratio Switcher */}
            <div className="flex items-center p-0.5 rounded-lg bg-slate-800 border border-slate-700/80 text-xs">
              <button
                type="button"
                onClick={() => setAspectRatio('9:16')}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md font-semibold transition ${
                  aspectRatio === '9:16'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
                title="Formato vertical para TikTok, Reels y CapCut"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">9:16 Vertical</span>
              </button>
              <button
                type="button"
                onClick={() => setAspectRatio('16:9')}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md font-semibold transition ${
                  aspectRatio === '16:9'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
                title="Formato horizontal panorámico"
              >
                <Monitor className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">16:9</span>
              </button>
            </div>

            {/* Resolution Quality Selector */}
            <div className="hidden sm:flex items-center p-0.5 rounded-lg bg-slate-800 border border-slate-700/80 text-xs">
              <button
                type="button"
                onClick={() => setVideoQuality('1080p')}
                className={`px-2 py-1 rounded-md transition font-semibold ${
                  videoQuality === '1080p'
                    ? 'bg-slate-700 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
                title="Resolución Full HD (1080p) - Máxima nitidez"
              >
                1080p
              </button>
              <button
                type="button"
                onClick={() => setVideoQuality('720p')}
                className={`px-2 py-1 rounded-md transition font-semibold ${
                  videoQuality === '720p'
                    ? 'bg-slate-700 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
                title="Resolución HD estándar (720p) - Exportación más rápida"
              >
                720p
              </button>
            </div>

            {/* Map Style Selector */}
            <div className="hidden md:flex items-center p-0.5 rounded-lg bg-slate-800 border border-slate-700/80 text-xs">
              <button
                type="button"
                onClick={() => setMapStyleKey('liberty')}
                className={`px-2 py-1 rounded-md transition ${
                  mapStyleKey === 'liberty'
                    ? 'bg-slate-700 text-white font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Clásico
              </button>
              <button
                type="button"
                onClick={() => setMapStyleKey('dark')}
                className={`px-2 py-1 rounded-md transition ${
                  mapStyleKey === 'dark'
                    ? 'bg-slate-700 text-white font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Noche
              </button>
            </div>

            {/* Download Video Button */}
            <button
              type="button"
              disabled={isRecording}
              onClick={onExportVideo}
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-md shadow-emerald-500/20 transition cursor-pointer disabled:opacity-50"
              title="Descargar video MP4 compatible con WhatsApp y CapCut"
            >
              <Download className="w-3.5 h-3.5 text-slate-950" />
              <span className="hidden sm:inline">Descargar MP4</span>
              <span className="sm:hidden">MP4</span>
            </button>

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              title="Cerrar modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
    </>
  );
}
