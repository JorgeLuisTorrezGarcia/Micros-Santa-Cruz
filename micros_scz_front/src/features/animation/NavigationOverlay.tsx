import type { AnimationSample } from './animation-trajectory.ts';

interface NavigationOverlayProps {
  sample: AnimationSample;
  watermarkText: string;
}

export function NavigationOverlay({ sample, watermarkText }: NavigationOverlayProps) {
  return (
    <>
      {/* Top Narrative Navigation Pill (Safe for TikTok/Reels/Shorts) */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 px-3.5 py-1.5 rounded-full bg-slate-900/95 backdrop-blur-md border border-white/20 shadow-2xl flex items-center gap-2 max-w-[85%] truncate pointer-events-none">
        <span
          className="w-2.5 h-2.5 rounded-full animate-ping flex-none"
          style={{ backgroundColor: sample.lineColor }}
        />
        <span className="text-xs font-bold text-white truncate">
          {sample.instruction}
        </span>
        <span className="text-[10px] text-slate-300 bg-slate-800/90 px-2 py-0.5 rounded-full font-mono font-semibold border border-white/10">
          {sample.lineLabel}
        </span>
      </div>

      {/* Discrete Brand Watermark for CapCut B-roll (Bottom Safe Zone) */}
      <div className="absolute bottom-2 left-4 z-20 pointer-events-none flex flex-col items-start gap-0.5 opacity-90">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-md bg-emerald-500 flex items-center justify-center text-[10px] font-black text-slate-950 shadow-md">
            SCZ
          </div>
          <span className="text-[11px] font-semibold text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
            {watermarkText}
          </span>
        </div>
        <span className="ml-7 text-[8px] font-medium text-slate-200 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
          © OpenStreetMap contributors · OpenFreeMap
        </span>
      </div>

      {/* 3D Heading Compass Pill */}
      <div className="absolute bottom-3 right-4 z-20 pointer-events-none text-[10px] font-mono text-slate-200 bg-slate-900/80 backdrop-blur-sm px-2.5 py-1 rounded-full border border-white/15 shadow-md flex items-center gap-1.5">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
        <span>3D Nav · {Math.round(sample.bearing)}°</span>
      </div>
    </>
  );
}
