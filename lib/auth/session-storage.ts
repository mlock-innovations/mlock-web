// The one place that stores who is signed in on this browser. The key names are the ones the app has
// always used, so people who are already signed in stay signed in.
export const SESSION_TOKEN_KEY = 'mlock_token';
export const SESSION_USER_KEY = 'mlock_uid';

/** The three storage functions this module needs, so tests can pass a fake. */
export type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export interface StoredSession {
  readonly token: string;
  /** Older sessions may have been stored without a user id. */
  readonly userId: string | null;
}

/** The browser's local storage, or null where it does not exist or is blocked (server rendering, private mode). */
function browserStorage(): StorageLike | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

/** Returns the stored session, or null when nobody is signed in or storage cannot be read. */
export function readStoredSession(storage: StorageLike | null = browserStorage()): StoredSession | null {
  if (storage === null) return null;
  try {
    const token = storage.getItem(SESSION_TOKEN_KEY);
    if (token === null || token === '') return null;
    return { token, userId: storage.getItem(SESSION_USER_KEY) };
  } catch {
    return null;
  }
}

/** Saves the session. Returns false, leaving nothing half-saved, when storage refuses. */
export function writeStoredSession(
  session: { readonly token: string; readonly userId: string },
  storage: StorageLike | null = browserStorage(),
): boolean {
  if (storage === null) return false;
  try {
    storage.setItem(SESSION_TOKEN_KEY, session.token);
    storage.setItem(SESSION_USER_KEY, session.userId);
    return true;
  } catch {
    clearStoredSession(storage);
    return false;
  }
}

/** Forgets the session. Never throws. */
export function clearStoredSession(storage: StorageLike | null = browserStorage()): void {
  if (storage === null) return;
  for (const key of [SESSION_TOKEN_KEY, SESSION_USER_KEY]) {
    try {
      storage.removeItem(key);
    } catch {
      // Storage is blocked: nothing more can be done, and nothing was stored through us anyway.
    }
  }
}

/**
 * Calls `listener` when another tab signs in, signs out or clears storage. Returns a function that stops
 * listening. The browser only sends this event to the tabs that did NOT make the change.
 */
export function onStoredSessionChange(listener: () => void, target: Window | null = typeof window === 'undefined' ? null : window): () => void {
  if (target === null) return () => undefined;
  const handler = (event: StorageEvent): void => {
    if (event.key === null || event.key === SESSION_TOKEN_KEY || event.key === SESSION_USER_KEY) listener();
  };
  target.addEventListener('storage', handler);
  return () => {
    target.removeEventListener('storage', handler);
  };
}
