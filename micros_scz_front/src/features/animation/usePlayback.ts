import { useState, useEffect, useRef } from 'react';
import { RouteAnimationTrajectory } from './animation-trajectory.ts';

export function usePlayback(trajectory: RouteAnimationTrajectory, playbackSpeed: number, recording: boolean) {
  const [progress, setProgress] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const position = useRef(0);

  const handleSeek = (value: number) => {
    position.current = value;
    setProgress(value);
  };
  const handleRestart = () => {
    handleSeek(0);
    setIsPlaying(true);
  };
  const handleTogglePlay = () => {
    if (progress >= 1) handleRestart();
    else setIsPlaying(playing => !playing);
  };

  useEffect(() => {
    if (!isPlaying || recording || !trajectory.isValid) return;
    let previous: number | undefined;
    let frame: number;
    const tick = (now: number) => {
      const elapsed = (now - (previous ?? now)) / 1000;
      previous = now;
      position.current = Math.min(1, position.current + elapsed * playbackSpeed / trajectory.totalDurationSeconds);
      setProgress(position.current);
      if (position.current >= 1) setIsPlaying(false);
      else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [isPlaying, recording, trajectory, playbackSpeed]);

  return { progress, isPlaying, setIsPlaying, handleTogglePlay, handleRestart, handleSeek };
}
