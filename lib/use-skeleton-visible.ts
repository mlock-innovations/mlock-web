import { useEffect, useState } from 'react';

// True only when loading has lasted longer than `delayMs`. A load that finishes faster never shows a
// skeleton at all (a grey flash that vanishes immediately looks like a glitch). Turns off the moment
// loading ends, and a new load waits the full delay again.
export function useSkeletonVisible(loading: boolean, delayMs = 150): boolean {
  const [elapsed, setElapsed] = useState(false);

  useEffect(() => {
    if (!loading) return undefined;
    const timer = setTimeout(() => setElapsed(true), delayMs);
    return () => {
      clearTimeout(timer);
      setElapsed(false);
    };
  }, [loading, delayMs]);

  return loading && elapsed;
}
