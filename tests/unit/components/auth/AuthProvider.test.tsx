import { act, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '@/components/auth/AuthProvider';
import { useAuthState } from '@/lib/auth/auth-context';
import { createAuthController, type AuthControllerDeps } from '@/lib/auth/auth-controller';
import { notifySessionRejected } from '@/lib/auth/session-events';
import type { StoredSession } from '@/lib/auth/session-storage';

function makeController(initial: StoredSession | null = null) {
  let stored: StoredSession | null = initial;
  const stopFollowing = vi.fn();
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
      onChange: () => stopFollowing,
    },
    firebaseSignOut: vi.fn(() => Promise.resolve()),
    onSessionEnded: vi.fn(),
  };
  return { controller: createAuthController(deps), stopFollowing };
}

function Probe() {
  const state = useAuthState();
  return (
    <p data-testid="probe">
      {state.status}|{state.token ?? 'none'}|{state.notice ?? 'no-notice'}
    </p>
  );
}

function probeText(): string | null {
  return screen.getByTestId('probe').textContent;
}

describe('AuthProvider and useAuthState', () => {
  it('shows signed out when no session is stored', () => {
    const { controller } = makeController(null);
    render(
      <AuthProvider controller={controller}>
        <Probe />
      </AuthProvider>,
    );
    expect(probeText()).toBe('signedOut|none|no-notice');
  });

  it('shows signed in with the stored token', () => {
    const { controller } = makeController({ token: 'tok-1', userId: 'u1' });
    render(
      <AuthProvider controller={controller}>
        <Probe />
      </AuthProvider>,
    );
    expect(probeText()).toBe('signedIn|tok-1|no-notice');
  });

  it('updates the screen when the controller changes', () => {
    const { controller } = makeController(null);
    render(
      <AuthProvider controller={controller}>
        <Probe />
      </AuthProvider>,
    );
    act(() => {
      controller.signIn({ token: 'tok-2', userId: 'u2' });
    });
    expect(probeText()).toBe('signedIn|tok-2|no-notice');
  });

  it('stops following other tabs when it is removed', () => {
    const { controller, stopFollowing } = makeController(null);
    const view = render(
      <AuthProvider controller={controller}>
        <Probe />
      </AuthProvider>,
    );
    expect(stopFollowing).not.toHaveBeenCalled();
    view.unmount();
    expect(stopFollowing).toHaveBeenCalledTimes(1);
  });

  it('ends the session when the API reports the current token as rejected', async () => {
    const { controller } = makeController({ token: 'tok-1', userId: 'u1' });
    render(
      <AuthProvider controller={controller}>
        <Probe />
      </AuthProvider>,
    );
    await act(async () => {
      notifySessionRejected({ token: 'tok-1' });
      await Promise.resolve();
    });
    expect(probeText()).toBe('signedOut|none|session-ended');
  });

  it('ignores a rejection that belongs to a different token', async () => {
    const { controller } = makeController({ token: 'tok-1', userId: 'u1' });
    render(
      <AuthProvider controller={controller}>
        <Probe />
      </AuthProvider>,
    );
    await act(async () => {
      notifySessionRejected({ token: 'an-older-token' });
      await Promise.resolve();
    });
    expect(probeText()).toBe('signedIn|tok-1|no-notice');
  });

  it('stops listening for rejections after it is removed', async () => {
    const { controller } = makeController({ token: 'tok-1', userId: 'u1' });
    const view = render(
      <AuthProvider controller={controller}>
        <Probe />
      </AuthProvider>,
    );
    view.unmount();
    notifySessionRejected({ token: 'tok-1' });
    await Promise.resolve();
    expect(controller.getState().status).toBe('signedIn');
  });

  it('throws a clear error when used outside the provider', () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Probe />)).toThrow('useAuthState must be used inside <AuthProvider>');
    quiet.mockRestore();
  });
});
