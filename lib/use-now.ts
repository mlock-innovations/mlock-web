import { useEffect, useState } from 'react';

// The current time as a number, refreshed every `intervalMs` while `active` is true. When it becomes
// active again it catches up on the next tick instead of showing the time it last saw.
export function useNow(active: boolean, intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!active) return undefined;
    const tick = () => setNow(Date.now());
    const firstTick = setTimeout(tick, 0);
    const timer = setInterval(tick, intervalMs);
    return () => {
      clearTimeout(firstTick);
      clearInterval(timer);
    };
  }, [active, intervalMs]);

  return now;
}
