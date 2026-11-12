export type FlightResult<T> = { readonly ran: true; readonly value: T } | { readonly ran: false };

export interface SingleFlight {
  /**
   * Runs the task unless another one is still running, in which case it does nothing and says `ran: false`.
   * The lock is taken at once (before React shows a spinner), so two quick taps cannot both go through, and it
   * is let go when the task ends, even when it fails (the failure is passed on).
   */
  run<T>(task: () => Promise<T>): Promise<FlightResult<T>>;
  isRunning(): boolean;
}

/** One-at-a-time guard for a button that sends money or opens a door. */
export function createSingleFlight(): SingleFlight {
  let running = false;
  return {
    async run<T>(task: () => Promise<T>): Promise<FlightResult<T>> {
      if (running) return { ran: false };
      running = true;
      try {
        return { ran: true, value: await task() };
      } finally {
        running = false;
      }
    },
    isRunning: () => running,
  };
}
