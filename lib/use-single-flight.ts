import { useCallback, useRef, useState } from 'react';

/**
 * Runs an async action at most once at a time, for buttons that move money or change a booking.
 *
 * The lock is a ref, so it closes at the very instant of the first tap. React state alone is not enough: it
 * only updates after the next render, so two fast taps could both get through. `isRunning` is state, for
 * showing a spinner and disabling the button.
 *
 * A second call while the first is still running does nothing and resolves to undefined.
 */
export function useSingleFlight(): {
  run: <T>(action: () => Promise<T>) => Promise<T | undefined>;
  isRunning: boolean;
} {
  const lockRef = useRef(false);
  const [isRunning, setIsRunning] = useState(false);

  const run = useCallback(async <T>(action: () => Promise<T>): Promise<T | undefined> => {
    if (lockRef.current) return undefined;
    lockRef.current = true;
    setIsRunning(true);
    try {
      return await action();
    } finally {
      lockRef.current = false;
      setIsRunning(false);
    }
  }, []);

  return { run, isRunning };
}
