'use client';

import { createContext, useContext, useSyncExternalStore } from 'react';
import type { AuthController, AuthState } from './auth-controller';

export const AuthControllerContext = createContext<AuthController | null>(null);

// What the server, and the browser's very first render, see before the stored session has been read.
// The same on both sides, so the page never mismatches while loading.
const LOADING_STATE: AuthState = { status: 'loading', token: null, userId: null, notice: null };

function useRequiredController(hookName: string): AuthController {
  const controller = useContext(AuthControllerContext);
  if (controller === null) {
    throw new Error(`${hookName} must be used inside <AuthProvider>`);
  }
  return controller;
}

/** The controller itself, for actions such as signing in or out. */
export function useAuthController(): AuthController {
  return useRequiredController('useAuthController');
}

/** The current sign-in state. The component re-renders whenever it changes. */
export function useAuthState(): AuthState {
  const controller = useRequiredController('useAuthState');
  return useSyncExternalStore(controller.subscribe, controller.getState, () => LOADING_STATE);
}
