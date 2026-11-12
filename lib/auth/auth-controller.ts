import type { StoredSession } from './session-storage';

export type AuthStatus = 'loading' | 'signedOut' | 'signedIn';

/** Why the person is signed out, when they did not choose it. */
export type AuthNotice = 'session-ended';

export interface AuthState {
  readonly status: AuthStatus;
  readonly token: string | null;
  readonly userId: string | null;
  readonly notice: AuthNotice | null;
}

export interface AuthControllerDeps {
  readonly storage: {
    read(): StoredSession | null;
    write(session: { readonly token: string; readonly userId: string }): boolean;
    clear(): void;
    onChange(listener: () => void): () => void;
  };
  /** Signs out of Firebase, so nothing can quietly sign this browser back in. */
  readonly firebaseSignOut: () => Promise<void>;
  /** Called whenever a session ends, so the app can forget data cached for that person. */
  readonly onSessionEnded: () => void;
}

export interface AuthController {
  getState(): AuthState;
  subscribe(listener: () => void): () => void;
  /** Reads the stored session and starts following other tabs. Returns a function that stops following. */
  start(): () => void;
  /** Called after the one-time password and the session exchange both worked. */
  signIn(session: { readonly token: string; readonly userId: string }): void;
  /** The person chose to sign out. */
  signOut(): Promise<void>;
  /**
   * The server says the session is no longer valid. Ends the session once, however many requests report it.
   * Pass the token the failed request carried: a late answer for an earlier session is then ignored.
   */
  handleSessionRejected(rejectedToken?: string): Promise<void>;
  dismissNotice(): void;
}

const LOADING: AuthState = { status: 'loading', token: null, userId: null, notice: null };
const SIGNED_OUT: AuthState = { status: 'signedOut', token: null, userId: null, notice: null };

function signedIn(session: StoredSession): AuthState {
  return { status: 'signedIn', token: session.token, userId: session.userId, notice: null };
}

function sameState(a: AuthState, b: AuthState): boolean {
  return a.status === b.status && a.token === b.token && a.userId === b.userId && a.notice === b.notice;
}

export function createAuthController(deps: AuthControllerDeps): AuthController {
  let state: AuthState = LOADING;
  const listeners = new Set<() => void>();

  // The only place the state changes. An identical state keeps the same object and tells nobody, which
  // React needs in order to avoid re-rendering in a loop.
  function setState(next: AuthState): void {
    if (sameState(state, next)) return;
    state = next;
    listeners.forEach((listener) => {
      listener();
    });
  }

  async function signOutOfFirebase(): Promise<void> {
    try {
      await deps.firebaseSignOut();
    } catch {
      // Firebase failing must never keep someone signed in here.
    }
  }

  function followOtherTab(): void {
    const stored = deps.storage.read();
    if (stored === null) {
      if (state.status === 'signedIn') {
        setState(SIGNED_OUT);
        deps.onSessionEnded();
      }
      return;
    }
    setState(signedIn(stored));
  }

  return {
    getState: () => state,

    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    start() {
      const stored = deps.storage.read();
      setState(stored === null ? SIGNED_OUT : signedIn(stored));
      return deps.storage.onChange(followOtherTab);
    },

    signIn(session) {
      // If the browser refuses to save (a private window, for example) this tab stays signed in anyway;
      // the session simply will not survive a reload.
      deps.storage.write(session);
      setState(signedIn(session));
    },

    async signOut() {
      deps.storage.clear();
      setState(SIGNED_OUT);
      deps.onSessionEnded();
      await signOutOfFirebase();
    },

    async handleSessionRejected(rejectedToken) {
      // The first rejection moves the state to signedOut before anything else happens, so later
      // rejections from requests that were already in flight find nobody signed in and do nothing.
      if (state.status !== 'signedIn') return;
      // A late answer for an earlier session must not end the one the person has signed in to since.
      if (rejectedToken !== undefined && rejectedToken !== state.token) return;
      deps.storage.clear();
      setState({ status: 'signedOut', token: null, userId: null, notice: 'session-ended' });
      deps.onSessionEnded();
      await signOutOfFirebase();
    },

    dismissNotice() {
      if (state.notice === null) return;
      setState({ ...state, notice: null });
    },
  };
}
