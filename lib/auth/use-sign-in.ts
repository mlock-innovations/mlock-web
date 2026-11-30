'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { useAuthController } from './auth-context';
import { createBrowserSignIn } from './browser-sign-in';
import type { SignInFlow, SignInFlowState } from './sign-in-flow';

export interface UseSignIn {
  /** What to draw: the step, the typed values, whether a request is running, and any problem to show. */
  readonly state: SignInFlowState;
  /** What the buttons call: sendCode, resendCode, verify, goBack, setPhone, setCode. */
  readonly flow: SignInFlow;
}

/** The sign-in flow for the sign-in page. Created once per visit and cleaned up when the page goes away. */
export function useSignIn(): UseSignIn {
  const controller = useAuthController();
  const [browserSignIn] = useState(() => createBrowserSignIn(controller));
  const { flow } = browserSignIn;

  useEffect(() => {
    return () => {
      browserSignIn.dispose();
    };
  }, [browserSignIn]);

  const state = useSyncExternalStore(flow.subscribe, flow.getState, flow.getState);
  return { state, flow };
}
