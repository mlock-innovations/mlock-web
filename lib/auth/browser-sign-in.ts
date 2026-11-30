import { api } from '@/lib/api';
import type { AuthController } from './auth-controller';
import { createFirebasePhoneGateway } from './firebase-phone-gateway';
import { signOutOfFirebase } from './firebase-sign-out';
import { RECAPTCHA_CONTAINER_ID } from './recaptcha-container';
import { createSessionExchanger } from './session-exchange';
import { createSignInFlow, type SignInFlow } from './sign-in-flow';

export interface BrowserSignIn {
  readonly flow: SignInFlow;
  /** Removes the bot check from the page. Call when the sign-in screen goes away. */
  dispose(): void;
}

/** The sign-in flow wired to the real Firebase, the real MLock API and the app's auth controller. */
export function createBrowserSignIn(controller: Pick<AuthController, 'signIn'>): BrowserSignIn {
  const gateway = createFirebasePhoneGateway(RECAPTCHA_CONTAINER_ID);
  const flow = createSignInFlow({
    gateway,
    exchange: createSessionExchanger({ api }),
    signIn: (session) => {
      controller.signIn(session);
    },
    firebaseSignOut: signOutOfFirebase,
  });
  return { flow, dispose: () => gateway.dispose() };
}
