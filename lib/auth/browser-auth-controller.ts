import { createAuthController, type AuthController } from './auth-controller';
import {
  clearStoredSession,
  onStoredSessionChange,
  readStoredSession,
  writeStoredSession,
} from './session-storage';

export interface BrowserAuthDeps {
  /** Signs out of Firebase, so nothing can quietly sign this browser back in. */
  readonly firebaseSignOut: () => Promise<void>;
  /** Called whenever a session ends, so the app can forget data cached for that person. */
  readonly onSessionEnded: () => void;
}

/** The auth controller wired to the real browser storage. Firebase and the data cache are passed in. */
export function createBrowserAuthController(deps: BrowserAuthDeps): AuthController {
  return createAuthController({
    storage: {
      read: () => readStoredSession(),
      write: (session) => writeStoredSession(session),
      clear: () => {
        clearStoredSession();
      },
      onChange: (listener) => onStoredSessionChange(listener),
    },
    firebaseSignOut: deps.firebaseSignOut,
    onSessionEnded: deps.onSessionEnded,
  });
}
