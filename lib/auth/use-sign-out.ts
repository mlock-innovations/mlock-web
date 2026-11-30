'use client';

import { useCallback } from 'react';
import { api } from '@/lib/api';
import { useAuthController } from './auth-context';

async function endSessionOnServer(token: string): Promise<void> {
  try {
    await api.post('/api/v1/auth/logout', undefined, token);
  } catch {
    // Signing out must always work, offline or not. The browser is already signed out; the server session
    // will expire on its own.
  }
}

/**
 * Returns the function that signs the person out. It signs out here first (state, cached data, Firebase),
 * then asks the server to end the session with the token the person had at the moment of the click. Because
 * the browser is already signed out by then, a "401" answer to that request is ignored and never shows a
 * false "your session ended" notice.
 */
export function useSignOut(): () => Promise<void> {
  const controller = useAuthController();
  return useCallback(async () => {
    const token = controller.getState().token;
    const locally = controller.signOut();
    const onServer = token === null ? Promise.resolve() : endSessionOnServer(token);
    await Promise.all([locally, onServer]);
  }, [controller]);
}
