/** How long the screen waits for the station to report the door open before it looks at the server again. */
export const UNLOCK_WAIT_MS = 30_000;

export interface UnlockWait {
  /** Starts (or restarts) the wait. */
  begin(): void;
  /** The door reported, or the request failed: stop waiting without timing out. */
  finish(): void;
  isWaiting(): boolean;
  /** The screen is gone: stop for good. */
  dispose(): void;
}

/**
 * The wait between "the server accepted the unlock request" and "the door really opened". The station answers
 * later over the live connection, so the Open Door button stays in its busy state until that report arrives,
 * the request fails, or this wait runs out. When it runs out, `onTimeout` is called once so the screen can check
 * the server, which is the truth about the door.
 */
export function createUnlockWait(onTimeout: () => void): UnlockWait {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let disposed = false;

  const clear = (): void => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
  };

  return {
    begin() {
      if (disposed) return;
      clear();
      timer = setTimeout(() => {
        timer = null;
        onTimeout();
      }, UNLOCK_WAIT_MS);
    },
    finish: clear,
    isWaiting: () => timer !== null,
    dispose() {
      disposed = true;
      clear();
    },
  };
}
