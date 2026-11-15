import { RecaptchaVerifier, signInWithPhoneNumber } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import type { PhoneAuthGateway } from './sign-in-flow';

export interface FirebasePhoneGateway extends PhoneAuthGateway {
  /** Removes the bot check from the page. Call when the sign-in screen goes away. */
  dispose(): void;
}

/**
 * Sends one-time passwords through Firebase phone sign-in, protected by an invisible reCAPTCHA that is
 * attached to the page element with the given id. That element must exist whenever a code is sent.
 *
 * A fresh reCAPTCHA is made for every send, and the previous one is cleared first, so a resend never meets
 * a stale or already-used check.
 */
export function createFirebasePhoneGateway(containerId: string): FirebasePhoneGateway {
  let verifier: RecaptchaVerifier | null = null;

  function clearVerifier(): void {
    if (verifier === null) return;
    const current = verifier;
    verifier = null;
    try {
      current.clear();
    } catch {
      // Cleaning up must never get in the way of the next send.
    }
  }

  return {
    async sendCode(phoneNumber) {
      clearVerifier();
      verifier = new RecaptchaVerifier(auth, containerId, { size: 'invisible' });
      try {
        const confirmation = await signInWithPhoneNumber(auth, phoneNumber, verifier);
        return {
          confirm: async (code: string) => (await confirmation.confirm(code)).user,
        };
      } catch (failure) {
        clearVerifier();
        throw failure;
      }
    },

    dispose: clearVerifier,
  };
}
