import { useEffect, useState } from 'react';
import { useCircuitStore } from '../store/useCircuitStore';

export function usePlayback() {
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const stepCursor = useCircuitStore((state) => state.stepCursor);
  const setCursor = useCircuitStore((state) => state.setCursor);
  const total = useCircuitStore((state) => state.circuit.cols.length);

  useEffect(() => {
    if (!playing) return;
    if (stepCursor >= total) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => setCursor(stepCursor + 1), 720 / speed);
    return () => window.clearTimeout(timer);
  }, [playing, speed, stepCursor, total, setCursor]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        useCircuitStore.getState().setCursor(useCircuitStore.getState().stepCursor + 1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        useCircuitStore.getState().setCursor(useCircuitStore.getState().stepCursor - 1);
      } else if (event.code === 'Space') {
        event.preventDefault();
        setPlaying((value) => !value);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  return {
    playing,
    setPlaying,
    speed,
    setSpeed,
    step: () => setCursor(stepCursor + 1),
    back: () => setCursor(stepCursor - 1),
    toggle: () => setPlaying((value) => !value),
    reset: () => { setPlaying(false); setCursor(0); },
    total,
    stepCursor,
  };
}
