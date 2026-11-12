import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '@/components/auth/AuthProvider';
import { createAuthController, type AuthController } from '@/lib/auth/auth-controller';
import { notifySessionRejected } from '@/lib/auth/session-events';
import type { StoredSession } from '@/lib/auth/session-storage';
import { useSignOut } from '@/lib/auth/use-sign-out';

const { post } = vi.hoisted(() => ({ post: vi.fn() }));

vi.mock('@/lib/api', () => ({ api: { post } }));

function setup(initial: StoredSession | null) {
  let stored: StoredSession | null = initial;
  const firebaseSignOut = vi.fn(() => Promise.resolve());
  const onSessionEnded = vi.fn();
  const controller: AuthController = createAuthController({
    storage: {
      read: () => stored,
      write: (session) => {
        stored = { token: session.token, userId: session.userId };
        return true;
      },
      clear: () => {
        stored = null;
      },
      onChange: () => () => undefined,
    },
    firebaseSignOut,
    onSessionEnded,
  });
  function Wrapper({ children }: { children: ReactNode }) {
    return <AuthProvider controller={controller}>{children}</AuthProvider>;
  }
  const { result } = renderHook(() => useSignOut(), { wrapper: Wrapper });
  return { controller, signOut: result.current, firebaseSignOut, onSessionEnded };
}

describe('useSignOut', () => {
  beforeEach(() => {
    post.mockReset();
    post.mockResolvedValue(undefined);
  });

  it('signs out locally: state, Firebase and cached data', async () => {
    const { controller, signOut, firebaseSignOut, onSessionEnded } = setup({ token: 'tok-1', userId: 'u1' });
    await signOut();
    expect(controller.getState().status).toBe('signedOut');
    expect(firebaseSignOut).toHaveBeenCalledTimes(1);
    expect(onSessionEnded).toHaveBeenCalledTimes(1);
  });

  it('asks the server to end the session, using the token the person had when they clicked', async () => {
    const { signOut } = setup({ token: 'tok-1', userId: 'u1' });
    await signOut();
    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith('/api/v1/auth/logout', undefined, 'tok-1');
  });

  it('is already signed out locally by the time the server is asked', async () => {
    const { controller, signOut } = setup({ token: 'tok-1', userId: 'u1' });
    let statusWhenServerWasAsked: string | null = null;
    post.mockImplementation(() => {
      statusWhenServerWasAsked = controller.getState().status;
      return Promise.resolve(undefined);
    });
    await signOut();
    expect(statusWhenServerWasAsked).toBe('signedOut');
  });

  it('still succeeds, and stays signed out, when the server cannot be reached', async () => {
    const { controller, signOut } = setup({ token: 'tok-1', userId: 'u1' });
    post.mockRejectedValue(new Error('offline'));
    await expect(signOut()).resolves.toBeUndefined();
    expect(controller.getState().status).toBe('signedOut');
  });

  it('does not show "session ended" when the server answers 401 to the logout request', async () => {
    const { controller, signOut } = setup({ token: 'tok-1', userId: 'u1' });
    post.mockImplementation(() => {
      // What the API client does when the server says this session is no longer valid.
      notifySessionRejected({ token: 'tok-1' });
      return Promise.reject(new Error('401'));
    });
    await signOut();
    expect(controller.getState()).toMatchObject({ status: 'signedOut', notice: null });
  });

  it('does not contact the server when nobody is signed in', async () => {
    const { signOut } = setup(null);
    await signOut();
    expect(post).not.toHaveBeenCalled();
  });
});
