import type { ExchangeableUser, SessionExchangeResult, SessionExchanger } from './session-exchange';
import {
  describeExchangeFailure,
  describeInvalidPhone,
  describeSendFailure,
  describeVerifyFailure,
  type SignInProblem,
} from './sign-in-problems';

/** A one-time password that was sent and is waiting to be checked. */
export interface CodeSession {
  confirm(code: string): Promise<ExchangeableUser>;
}

/** Whatever sends the one-time password. In the browser this is Firebase phone sign-in. */
export interface PhoneAuthGateway {
  sendCode(phoneNumber: string): Promise<CodeSession>;
}

export type SignInStep = 'phone' | 'otp';

export interface SignInFlowState {
  readonly step: SignInStep;
  /** Digits only, at most 10. */
  readonly phone: string;
  /** Digits only, at most 6. */
  readonly code: string;
  readonly busy: boolean;
  readonly problem: SignInProblem | null;
}

export interface SignInFlowDeps {
  readonly gateway: PhoneAuthGateway;
  readonly exchange: SessionExchanger;
  /** Called once the server has given us a session. */
  readonly signIn: (session: { readonly token: string; readonly userId: string }) => void;
  readonly firebaseSignOut: () => Promise<void>;
}

export interface SignInFlow {
  getState(): SignInFlowState;
  subscribe(listener: () => void): () => void;
  setPhone(raw: string): void;
  setCode(raw: string): void;
  sendCode(): Promise<void>;
  resendCode(): Promise<void>;
  verify(): Promise<void>;
  goBack(): void;
}

const INDIAN_MOBILE = /^[6-9]\d{9}$/;
const PHONE_LENGTH = 10;
const CODE_LENGTH = 6;

const INITIAL_STATE: SignInFlowState = { step: 'phone', phone: '', code: '', busy: false, problem: null };

function digitsOnly(raw: string, maxLength: number): string {
  return raw.replace(/\D/g, '').slice(0, maxLength);
}

export function createSignInFlow(deps: SignInFlowDeps): SignInFlow {
  let state: SignInFlowState = INITIAL_STATE;
  const listeners = new Set<() => void>();

  // The code that was sent, and, after a correct code, the Firebase user it produced. The user is kept when
  // MLock's server could not be reached, because a one-time password can only be used once: pressing Verify
  // again must retry the exchange, not the code.
  let codeSession: CodeSession | null = null;
  let confirmed: { readonly user: ExchangeableUser; readonly code: string } | null = null;

  // The only place the state changes. A change that alters nothing keeps the same object and tells nobody.
  function update(patch: Partial<SignInFlowState>): void {
    const keys = Object.keys(patch) as Array<keyof SignInFlowState>;
    if (keys.every((key) => state[key] === patch[key])) return;
    state = { ...state, ...patch };
    listeners.forEach((listener) => {
      listener();
    });
  }

  async function requestNewCode(): Promise<void> {
    update({ busy: true, problem: null });
    try {
      codeSession = await deps.gateway.sendCode(`+91${state.phone}`);
      confirmed = null;
      update({ step: 'otp', code: '', busy: false });
    } catch (failure) {
      update({ busy: false, problem: describeSendFailure(failure) });
    }
  }

  async function exchangeSafely(user: ExchangeableUser): Promise<SessionExchangeResult> {
    try {
      return await deps.exchange(user);
    } catch {
      // The exchanger is not expected to throw. If it ever does, the screen must still recover.
      return { kind: 'unavailable' };
    }
  }

  return {
    getState: () => state,

    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    setPhone(raw) {
      update({ phone: digitsOnly(raw, PHONE_LENGTH), problem: null });
    },

    setCode(raw) {
      update({ code: digitsOnly(raw, CODE_LENGTH), problem: null });
    },

    async sendCode() {
      if (state.busy) return;
      if (!INDIAN_MOBILE.test(state.phone)) {
        update({ problem: describeInvalidPhone() });
        return;
      }
      await requestNewCode();
    },

    async resendCode() {
      if (state.busy || state.step !== 'otp') return;
      await requestNewCode();
    },

    async verify() {
      if (state.busy || state.code.length !== CODE_LENGTH) return;
      const code = state.code;
      update({ busy: true, problem: null });

      let user: ExchangeableUser;
      if (confirmed !== null && confirmed.code === code) {
        user = confirmed.user;
      } else {
        if (codeSession === null) {
          update({ busy: false });
          return;
        }
        try {
          user = await codeSession.confirm(code);
        } catch (failure) {
          const problem = describeVerifyFailure(failure);
          const wrongOrExpired = problem.kind === 'code-wrong' || problem.kind === 'code-expired';
          update({ busy: false, problem, ...(wrongOrExpired ? { code: '' } : {}) });
          return;
        }
      }

      const result = await exchangeSafely(user);

      if (result.kind === 'ok') {
        confirmed = null;
        deps.signIn({ token: result.sessionToken, userId: result.userId });
        update({ busy: false });
        return;
      }

      if (result.kind === 'unavailable') {
        confirmed = { user, code };
        update({ busy: false, problem: describeExchangeFailure(result) });
        return;
      }

      // The server clearly refused this account: leave nothing signed in behind, and start over.
      confirmed = null;
      codeSession = null;
      try {
        await deps.firebaseSignOut();
      } catch {
        // Firebase failing must not trap the person on this screen.
      }
      update({ busy: false, step: 'phone', code: '', problem: describeExchangeFailure(result) });
    },

    goBack() {
      if (state.busy) return;
      confirmed = null;
      codeSession = null;
      update({ step: 'phone', code: '', problem: null });
    },
  };
}
