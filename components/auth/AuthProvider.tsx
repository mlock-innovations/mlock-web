'use client';

import { useEffect, type ReactNode } from 'react';
import { AuthControllerContext } from '@/lib/auth/auth-context';
import type { AuthController } from '@/lib/auth/auth-controller';
import { setSessionRejectedHandler } from '@/lib/auth/session-events';

interface AuthProviderProps {
  readonly controller: AuthController;
  readonly children: ReactNode;
}

/**
 * Makes the auth controller available to the whole app and keeps it connected to the outside world:
 * the stored session (including other tabs) and the API client's "this session was rejected" notes.
 */
export function AuthProvider({ controller, children }: AuthProviderProps) {
  useEffect(() => {
    const stopFollowing = controller.start();
    const stopListening = setSessionRejectedHandler(({ token }) => {
      void controller.handleSessionRejected(token);
    });
    return () => {
      stopListening();
      stopFollowing();
    };
  }, [controller]);

  return <AuthControllerContext.Provider value={controller}>{children}</AuthControllerContext.Provider>;
}
