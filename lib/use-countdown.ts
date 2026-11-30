'use client';

import { useCallback, useEffect, useState } from 'react';

const TICK_MS = 250;

export interface Countdown {
  /** Whole seconds left, rounded up. Zero when nothing is counting. */
  readonly secondsLeft: number;
  /** Starts counting from the given number of seconds, replacing any countdown already running. */
  start(seconds: number): void;
}

/**
 * A countdown measured against the clock, not by counting timer ticks. Browsers slow timers down in
 * background tabs, so a tick-counting countdown would be wrong by the time the person comes back.
 */
export function useCountdown(): Countdown {
  const [deadline, setDeadline] = useState<number | null>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (deadline === null) return;
    const timer = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= deadline) setDeadline(null);
    }, TICK_MS);
    return () => {
      clearInterval(timer);
    };
  }, [deadline]);

  const start = useCallback((seconds: number) => {
    const current = Date.now();
    setNow(current);
    setDeadline(seconds > 0 ? current + seconds * 1000 : null);
  }, []);

  const secondsLeft = deadline === null ? 0 : Math.max(0, Math.ceil((deadline - now) / 1000));
  return { secondsLeft, start };
}
