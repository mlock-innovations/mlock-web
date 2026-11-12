import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react';
import { useEffect } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { signOutOfFirebase } from '@/lib/auth/firebase-sign-out';
import { useAuthController, useAuthState } from '@/lib/auth/auth-context';
import type { AuthController } from '@/lib/auth/auth-controller';
import { SESSION_TOKEN_KEY, SESSION_USER_KEY } from '@/lib/auth/session-storage';
import { Providers } from '@/lib/providers';

vi.mock('@/lib/auth/firebase-sign-out', () => ({ signOutOfFirebase: vi.fn(() => Promise.resolve()) }));

const handles: { queryClient: QueryClient | null; controller: AuthController | null } = {
  queryClient: null,
  controller: null,
};

function Harness() {
  const queryClient = useQueryClient();
  const controller = useAuthController();
  const { status } = useAuthState();
  useEffect(() => {
    handles.queryClient = queryClient;
    handles.controller = controller;
  }, [queryClient, controller]);
  return <p data-testid="status">{status}</p>;
}

function storeSession(): void {
  localStorage.setItem(SESSION_TOKEN_KEY, 'tok-1');
  localStorage.setItem(SESSION_USER_KEY, 'u1');
}

describe('Providers', () => {
  beforeEach(() => {
    localStorage.clear();
    handles.queryClient = null;
    handles.controller = null;
    vi.mocked(signOutOfFirebase).mockClear();
  });

  it('gives the app a signed-out state when nothing is stored', () => {
    render(
      <Providers>
        <Harness />
      </Providers>,
    );
    expect(screen.getByTestId('status').textContent).toBe('signedOut');
  });

  it('gives the app a signed-in state when a session is stored', () => {
    storeSession();
    render(
      <Providers>
        <Harness />
      </Providers>,
    );
    expect(screen.getByTestId('status').textContent).toBe('signedIn');
  });

  it('forgets cached data and signs out of Firebase when the session ends', async () => {
    storeSession();
    render(
      <Providers>
        <Harness />
      </Providers>,
    );
    const { queryClient, controller } = handles;
    if (queryClient === null || controller === null) throw new Error('harness did not mount');
    queryClient.setQueryData(['wallet'], { balancePaise: 5000 });
    expect(queryClient.getQueryData(['wallet'])).toBeDefined();

    await act(async () => {
      await controller.signOut();
    });

    expect(queryClient.getQueryData(['wallet'])).toBeUndefined();
    expect(signOutOfFirebase).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('status').textContent).toBe('signedOut');
  });
});
