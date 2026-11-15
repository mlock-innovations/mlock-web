import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createBrowserAuthController } from '@/lib/auth/browser-auth-controller';
import { SESSION_TOKEN_KEY, SESSION_USER_KEY } from '@/lib/auth/session-storage';

function setup() {
  const firebaseSignOut = vi.fn(() => Promise.resolve());
  const onSessionEnded = vi.fn();
  const controller = createBrowserAuthController({ firebaseSignOut, onSessionEnded });
  return { controller, firebaseSignOut, onSessionEnded };
}

function otherTabRemovedSession(): void {
  localStorage.removeItem(SESSION_TOKEN_KEY);
  localStorage.removeItem(SESSION_USER_KEY);
  window.dispatchEvent(new StorageEvent('storage', { key: SESSION_TOKEN_KEY, newValue: null, storageArea: localStorage }));
}

describe('createBrowserAuthController', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('picks up a session that is already stored when it starts', () => {
    localStorage.setItem(SESSION_TOKEN_KEY, 'tok-1');
    localStorage.setItem(SESSION_USER_KEY, 'u1');
    const { controller } = setup();
    const stop = controller.start();
    expect(controller.getState()).toMatchObject({ status: 'signedIn', token: 'tok-1', userId: 'u1' });
    stop();
  });

  it('is signed out when nothing is stored', () => {
    const { controller } = setup();
    const stop = controller.start();
    expect(controller.getState().status).toBe('signedOut');
    stop();
  });

  it('saves the session in the browser when signing in', () => {
    const { controller } = setup();
    const stop = controller.start();
    controller.signIn({ token: 'tok-2', userId: 'u2' });
    expect(localStorage.getItem(SESSION_TOKEN_KEY)).toBe('tok-2');
    expect(localStorage.getItem(SESSION_USER_KEY)).toBe('u2');
    stop();
  });

  it('clears the browser, signs out of Firebase and tells the app when signing out', async () => {
    localStorage.setItem(SESSION_TOKEN_KEY, 'tok-1');
    localStorage.setItem(SESSION_USER_KEY, 'u1');
    const { controller, firebaseSignOut, onSessionEnded } = setup();
    const stop = controller.start();
    await controller.signOut();
    expect(localStorage.getItem(SESSION_TOKEN_KEY)).toBeNull();
    expect(localStorage.getItem(SESSION_USER_KEY)).toBeNull();
    expect(firebaseSignOut).toHaveBeenCalledTimes(1);
    expect(onSessionEnded).toHaveBeenCalledTimes(1);
    expect(controller.getState().status).toBe('signedOut');
    stop();
  });

  it('signs this tab out when another tab removes the session, without calling Firebase again', () => {
    localStorage.setItem(SESSION_TOKEN_KEY, 'tok-1');
    localStorage.setItem(SESSION_USER_KEY, 'u1');
    const { controller, firebaseSignOut, onSessionEnded } = setup();
    const stop = controller.start();
    otherTabRemovedSession();
    expect(controller.getState().status).toBe('signedOut');
    expect(onSessionEnded).toHaveBeenCalledTimes(1);
    expect(firebaseSignOut).not.toHaveBeenCalled();
    stop();
  });

  it('stops following other tabs once the returned function is called', () => {
    localStorage.setItem(SESSION_TOKEN_KEY, 'tok-1');
    localStorage.setItem(SESSION_USER_KEY, 'u1');
    const { controller, onSessionEnded } = setup();
    const stop = controller.start();
    stop();
    otherTabRemovedSession();
    expect(controller.getState().status).toBe('signedIn');
    expect(onSessionEnded).not.toHaveBeenCalled();
  });
});
