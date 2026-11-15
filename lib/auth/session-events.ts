export interface SessionRejectedEvent {
  /** The session token the failed request carried. */
  readonly token: string;
}

export type SessionRejectedHandler = (event: SessionRejectedEvent) => void;

// A shared mailbox between the API client, which is created when the page loads, and the auth controller,
// which is created later inside React. Only one reader is ever active: the mounted auth provider.
let current: SessionRejectedHandler | null = null;

/**
 * Registers the reader for "the session was rejected" notes. Returns a function that removes it, but only
 * if it is still the active one, so a late cleanup can never disconnect a newer reader.
 */
export function setSessionRejectedHandler(handler: SessionRejectedHandler): () => void {
  current = handler;
  return () => {
    if (current === handler) current = null;
  };
}

/** Called by the API client. Does nothing when nobody is listening, and never throws. */
export function notifySessionRejected(event: SessionRejectedEvent): void {
  try {
    current?.(event);
  } catch {
    // A failing reader must never change what the API client does.
  }
}
