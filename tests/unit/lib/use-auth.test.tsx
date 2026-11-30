import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '@/components/auth/AuthProvider';
import { createAuthController, type AuthController, type AuthControllerDeps } from '@/lib/auth/auth-controller';
import type { StoredSession } from '@/lib/auth/session-storage';
import { useAuth } from '@/lib/useAuth';

const { router } = vi.hoisted(() => ({ router: { replace: vi.fn() } }));

vi.mock('next/navigation', () => ({ useRouter: () => router }));

function makeController(initial: StoredSession | null): AuthController {
  let stored: StoredSession | null = initial;
  const deps: AuthControllerDeps = {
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
    firebaseSignOut: vi.fn(() => Promise.resolve()),
    onSessionEnded: vi.fn(),
  };
  return createAuthController(deps);
}

function wrapperFor(controller: AuthController) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <AuthProvider controller={controller}>{children}</AuthProvider>;
  };
}

describe('useAuth', () => {
  it('is ready with the token and user id when signed in, and does not redirect', () => {
    router.replace.mockClear();
    const controller = makeController({ token: 'tok-1', userId: 'u1' });
    const { result } = renderHook(() => useAuth(), { wrapper: wrapperFor(controller) });
    expect(result.current).toEqual({ token: 'tok-1', userId: 'u1', ready: true });
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('is not ready and redirects to the sign-in page when signed out', () => {
    router.replace.mockClear();
    const controller = makeController(null);
    const { result } = renderHook(() => useAuth(), { wrapper: wrapperFor(controller) });
    expect(result.current).toEqual({ token: null, userId: null, ready: false });
    expect(router.replace).toHaveBeenCalledTimes(1);
    expect(router.replace).toHaveBeenCalledWith('/auth/signin');
  });

  it('is not ready and does not redirect while the stored session has not been read yet', () => {
    router.replace.mockClear();
    const real = makeController({ token: 'tok-1', userId: 'u1' });
    // Never starts, so the state stays "loading".
    const notStarted: AuthController = { ...real, start: () => () => undefined };
    const { result } = renderHook(() => useAuth(), { wrapper: wrapperFor(notStarted) });
    expect(result.current).toEqual({ token: null, userId: null, ready: false });
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('redirects when the session ends while the person is on the page', async () => {
    router.replace.mockClear();
    const controller = makeController({ token: 'tok-1', userId: 'u1' });
    const { result } = renderHook(() => useAuth(), { wrapper: wrapperFor(controller) });
    expect(router.replace).not.toHaveBeenCalled();
    await act(async () => {
      await controller.handleSessionRejected('tok-1');
    });
    expect(result.current.ready).toBe(false);
    expect(router.replace).toHaveBeenCalledWith('/auth/signin');
  });
});
