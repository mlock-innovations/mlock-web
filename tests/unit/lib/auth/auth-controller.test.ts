import { describe, expect, it, vi } from 'vitest';
import { createAuthController } from '@/lib/auth/auth-controller';
import type { StoredSession } from '@/lib/auth/session-storage';

// The controller holds "who is signed in" and the few things that can change it. React only displays it.

interface SessionInput {
  token: string;
  userId: string;
}

function setup(initial: StoredSession | null = null, options: { refuseWrites?: boolean; firebaseFails?: boolean } = {}) {
  let stored = initial;
  const listeners = new Set<() => void>();

  const storage = {
    read: vi.fn<() => StoredSession | null>(() => stored),
    write: vi.fn<(session: SessionInput) => boolean>((session) => {
      if (options.refuseWrites) return false;
      stored = { token: session.token, userId: session.userId };
      return true;
    }),
    clear: vi.fn<() => void>(() => {
      stored = null;
    }),
    onChange: vi.fn<(listener: () => void) => () => void>((listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    }),
  };
  const firebaseSignOut = options.firebaseFails
    ? vi.fn<() => Promise<void>>().mockRejectedValue(new Error('firebase is down'))
    : vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
  const onSessionEnded = vi.fn<() => void>();
  const controller = createAuthController({ storage, firebaseSignOut, onSessionEnded });

  return {
    controller,
    storage,
    firebaseSignOut,
    onSessionEnded,
    listenerCount: () => listeners.size,
    /** Another tab changed the stored session. */
    otherTabChanges(next: StoredSession | null) {
      stored = next;
      listeners.forEach((listener) => {
        listener();
      });
    },
  };
}

const SESSION: StoredSession = { token: 'tok-1', userId: 'user-1' };

describe('before it starts', () => {
  it('says it is still loading, with nobody signed in', () => {
    const { controller } = setup(SESSION);
    expect(controller.getState()).toEqual({ status: 'loading', token: null, userId: null, notice: null });
  });
});

describe('start', () => {
  it('signs in from the stored session, without any network call', () => {
    const { controller } = setup(SESSION);
    controller.start();
    expect(controller.getState()).toEqual({ status: 'signedIn', token: 'tok-1', userId: 'user-1', notice: null });
  });

  it('is signed out when nothing is stored', () => {
    const { controller } = setup(null);
    controller.start();
    expect(controller.getState()).toEqual({ status: 'signedOut', token: null, userId: null, notice: null });
  });

  it('tells subscribers when the state becomes known', () => {
    const { controller } = setup(SESSION);
    const listener = vi.fn<() => void>();
    controller.subscribe(listener);
    controller.start();
    expect(listener).toHaveBeenCalled();
  });

  it('stops listening to other tabs when stopped', () => {
    const { controller, listenerCount } = setup(SESSION);
    const stop = controller.start();
    expect(listenerCount()).toBe(1);
    stop();
    expect(listenerCount()).toBe(0);
  });

  it('can be started again after being stopped', () => {
    const { controller, otherTabChanges } = setup(SESSION);
    controller.start()();
    otherTabChanges(null);
    controller.start();
    expect(controller.getState().status).toBe('signedOut');
  });
});

describe('getState', () => {
  it('returns the same object until something changes', () => {
    const { controller } = setup(SESSION);
    controller.start();
    expect(controller.getState()).toBe(controller.getState());
  });

  it('returns a new object after a change', () => {
    const { controller } = setup(SESSION);
    controller.start();
    const before = controller.getState();
    controller.dismissNotice();
    controller.signIn({ token: 'tok-2', userId: 'user-2' });
    expect(controller.getState()).not.toBe(before);
  });
});

describe('signIn (after the one-time password worked)', () => {
  it('signs in and saves the session', () => {
    const { controller, storage } = setup(null);
    controller.start();
    controller.signIn({ token: 'tok-9', userId: 'user-9' });
    expect(controller.getState()).toEqual({ status: 'signedIn', token: 'tok-9', userId: 'user-9', notice: null });
    expect(storage.write).toHaveBeenCalledWith({ token: 'tok-9', userId: 'user-9' });
  });

  it('removes an old "session ended" notice', async () => {
    const { controller } = setup(SESSION);
    controller.start();
    await controller.handleSessionRejected();
    expect(controller.getState().notice).toBe('session-ended');
    controller.signIn({ token: 'tok-2', userId: 'user-1' });
    expect(controller.getState().notice).toBeNull();
  });

  it('keeps this tab signed in even when the browser refuses to save', () => {
    const { controller } = setup(null, { refuseWrites: true });
    controller.start();
    controller.signIn({ token: 'tok-9', userId: 'user-9' });
    expect(controller.getState()).toEqual({ status: 'signedIn', token: 'tok-9', userId: 'user-9', notice: null });
  });
});

describe('signOut (the person chose to sign out)', () => {
  it('clears everything, signs out of Firebase and tells the app to forget its cached data', async () => {
    const { controller, storage, firebaseSignOut, onSessionEnded } = setup(SESSION);
    controller.start();

    await controller.signOut();

    expect(controller.getState()).toEqual({ status: 'signedOut', token: null, userId: null, notice: null });
    expect(storage.clear).toHaveBeenCalled();
    expect(firebaseSignOut).toHaveBeenCalledTimes(1);
    expect(onSessionEnded).toHaveBeenCalledTimes(1);
  });

  it('still signs out here when Firebase fails, and does not throw', async () => {
    const { controller } = setup(SESSION, { firebaseFails: true });
    controller.start();

    await expect(controller.signOut()).resolves.toBeUndefined();

    expect(controller.getState().status).toBe('signedOut');
  });

  it('is harmless when nobody is signed in', async () => {
    const { controller } = setup(null);
    controller.start();

    await expect(controller.signOut()).resolves.toBeUndefined();

    expect(controller.getState().status).toBe('signedOut');
  });
});

describe('handleSessionRejected (the server says the session is no longer valid)', () => {
  it('signs out with a notice, clears the stored session and signs out of Firebase', async () => {
    const { controller, storage, firebaseSignOut, onSessionEnded } = setup(SESSION);
    controller.start();

    await controller.handleSessionRejected();

    expect(controller.getState()).toEqual({ status: 'signedOut', token: null, userId: null, notice: 'session-ended' });
    expect(storage.clear).toHaveBeenCalled();
    expect(firebaseSignOut).toHaveBeenCalledTimes(1);
    expect(onSessionEnded).toHaveBeenCalledTimes(1);
  });

  it('happens only once even if several requests fail at the same moment', async () => {
    const { controller, firebaseSignOut, onSessionEnded } = setup(SESSION);
    controller.start();

    await Promise.all([controller.handleSessionRejected(), controller.handleSessionRejected(), controller.handleSessionRejected()]);

    expect(firebaseSignOut).toHaveBeenCalledTimes(1);
    expect(onSessionEnded).toHaveBeenCalledTimes(1);
  });

  it('is ignored when nobody is signed in', async () => {
    const { controller, firebaseSignOut, onSessionEnded } = setup(null);
    controller.start();

    await controller.handleSessionRejected();

    expect(controller.getState().notice).toBeNull();
    expect(firebaseSignOut).not.toHaveBeenCalled();
    expect(onSessionEnded).not.toHaveBeenCalled();
  });

  it('still ends the session when Firebase fails, and does not throw', async () => {
    const { controller } = setup(SESSION, { firebaseFails: true });
    controller.start();

    await expect(controller.handleSessionRejected()).resolves.toBeUndefined();

    expect(controller.getState()).toEqual({ status: 'signedOut', token: null, userId: null, notice: 'session-ended' });
  });

  it('works again after the person signs in again', async () => {
    const { controller, firebaseSignOut } = setup(SESSION);
    controller.start();
    await controller.handleSessionRejected();
    controller.signIn({ token: 'tok-2', userId: 'user-1' });

    await controller.handleSessionRejected();

    expect(controller.getState().notice).toBe('session-ended');
    expect(firebaseSignOut).toHaveBeenCalledTimes(2);
  });
});

describe('dismissNotice', () => {
  it('removes the notice', async () => {
    const { controller } = setup(SESSION);
    controller.start();
    await controller.handleSessionRejected();

    controller.dismissNotice();

    expect(controller.getState().notice).toBeNull();
  });

  it('does nothing, and tells nobody, when there is no notice', () => {
    const { controller } = setup(SESSION);
    controller.start();
    const listener = vi.fn<() => void>();
    controller.subscribe(listener);

    controller.dismissNotice();

    expect(listener).not.toHaveBeenCalled();
  });
});

describe('another tab changes the session', () => {
  it('signs this tab out when the other tab signed out, without touching Firebase again', () => {
    const { controller, otherTabChanges, firebaseSignOut, onSessionEnded } = setup(SESSION);
    controller.start();

    otherTabChanges(null);

    expect(controller.getState()).toEqual({ status: 'signedOut', token: null, userId: null, notice: null });
    expect(firebaseSignOut).not.toHaveBeenCalled();
    expect(onSessionEnded).toHaveBeenCalledTimes(1);
  });

  it('follows a new sign-in made in the other tab', () => {
    const { controller, otherTabChanges } = setup(null);
    controller.start();

    otherTabChanges({ token: 'tok-7', userId: 'user-7' });

    expect(controller.getState()).toEqual({ status: 'signedIn', token: 'tok-7', userId: 'user-7', notice: null });
  });

  it('ignores a change that leaves the session the same', () => {
    const { controller, otherTabChanges } = setup(SESSION);
    controller.start();
    const listener = vi.fn<() => void>();
    controller.subscribe(listener);

    otherTabChanges({ token: 'tok-1', userId: 'user-1' });

    expect(listener).not.toHaveBeenCalled();
  });

  it('can end the session again later after following another tab sign-in', async () => {
    const { controller, otherTabChanges, firebaseSignOut } = setup(SESSION);
    controller.start();
    await controller.handleSessionRejected();
    otherTabChanges({ token: 'tok-7', userId: 'user-7' });

    await controller.handleSessionRejected();

    expect(controller.getState().status).toBe('signedOut');
    expect(firebaseSignOut).toHaveBeenCalledTimes(2);
  });
});

describe('subscribe', () => {
  it('stops telling a subscriber once it unsubscribes', () => {
    const { controller } = setup(SESSION);
    const listener = vi.fn<() => void>();
    const unsubscribe = controller.subscribe(listener);
    unsubscribe();

    controller.start();

    expect(listener).not.toHaveBeenCalled();
  });
});

describe('a rejection reported for an earlier session', () => {
  it('is ignored when the failing request used a different token than the current session', async () => {
    const { controller, firebaseSignOut } = setup(SESSION);
    controller.start();

    await controller.handleSessionRejected('token-from-an-earlier-session');

    expect(controller.getState().status).toBe('signedIn');
    expect(firebaseSignOut).not.toHaveBeenCalled();
  });

  it('ends the session when the failing request used the current token', async () => {
    const { controller } = setup(SESSION);
    controller.start();

    await controller.handleSessionRejected('tok-1');

    expect(controller.getState()).toEqual({ status: 'signedOut', token: null, userId: null, notice: 'session-ended' });
  });
});
