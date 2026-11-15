import { ApiError } from '../api-error';
import { ERROR_CODES } from '../errors';

/** The only parts of a Firebase user this module needs. */
export interface ExchangeableUser {
  readonly uid: string;
  getIdToken(): Promise<string>;
}

/** The only part of the API client this module needs. The answer is checked here, never trusted. */
export interface ExchangeApi {
  post(path: string, body: unknown): Promise<unknown>;
}

export type SessionExchangeResult =
  | { readonly kind: 'ok'; readonly sessionToken: string; readonly userId: string }
  /** The server clearly refused this login (bad token, deactivated account...). Signing out is correct. */
  | { readonly kind: 'rejected'; readonly status: number }
  /** Could not complete (no network, timeout, 5xx, bad answer). The person must NOT be signed out. */
  | { readonly kind: 'unavailable' };

export interface SessionExchangerOptions {
  readonly api: ExchangeApi;
  readonly sleep?: (ms: number) => Promise<void>;
  /** Waits between attempts. The number of entries is the number of retries. */
  readonly retryDelaysMs?: readonly number[];
  /** Told the final outcome once when it is not a success. A failure inside it is ignored. */
  readonly report?: (outcome: 'rejected' | 'unavailable', error: unknown) => void;
}

export type SessionExchanger = (user: ExchangeableUser) => Promise<SessionExchangeResult>;

const LOGIN_PATH = '/api/v1/auth/login';
const DEFAULT_RETRY_DELAYS_MS: readonly number[] = [1_000, 2_000, 4_000];

type Failure = { readonly transient: true } | { readonly transient: false; readonly status: number };

function classifyFailure(error: unknown): Failure {
  if (!(error instanceof ApiError)) return { transient: true };
  // No answer at all (offline, timeout, server not running) or an answer we could not read.
  if (error.status === 0 || error.isNetwork || error.code === ERROR_CODES.INVALID_RESPONSE) return { transient: true };
  if (error.status >= 500 || error.status === 408 || error.status === 429) return { transient: true };
  return { transient: false, status: error.status };
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function readLoginAnswer(answer: unknown): { sessionToken: string; userId: string } {
  const data = asRecord(asRecord(answer)?.['data']);
  const sessionToken = data?.['sessionToken'];
  const userId = asRecord(data?.['user'])?.['userId'];
  if (typeof sessionToken !== 'string' || sessionToken === '' || typeof userId !== 'string' || userId === '') {
    throw new Error('The login answer did not contain a session token and a user id');
  }
  return { sessionToken, userId };
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Builds the function that exchanges a Firebase user for an MLock session token.
 * - Only one exchange runs at a time per user: overlapping callers share it. Two sessions created for the
 *   same person would end each other, because the backend allows one active session per user.
 * - Temporary problems are retried with waiting in between and reported as `unavailable`, never as a
 *   refusal, so a server hiccup cannot sign anyone out.
 */
export function createSessionExchanger(options: SessionExchangerOptions): SessionExchanger {
  const sleep = options.sleep ?? defaultSleep;
  const retryDelays = options.retryDelaysMs ?? DEFAULT_RETRY_DELAYS_MS;
  const inFlight = new Map<string, Promise<SessionExchangeResult>>();

  function report(outcome: 'rejected' | 'unavailable', error: unknown): void {
    try {
      options.report?.(outcome, error);
    } catch {
      // Reporting is best effort and must never change what the person sees.
    }
  }

  async function attemptLogin(user: ExchangeableUser): Promise<{ sessionToken: string; userId: string }> {
    const idToken = await user.getIdToken();
    const answer = await options.api.post(LOGIN_PATH, { idToken });
    return readLoginAnswer(answer);
  }

  async function run(user: ExchangeableUser): Promise<SessionExchangeResult> {
    let lastError: unknown;

    for (let attempt = 0; attempt <= retryDelays.length; attempt += 1) {
      try {
        const { sessionToken, userId } = await attemptLogin(user);
        return { kind: 'ok', sessionToken, userId };
      } catch (error) {
        lastError = error;
        const failure = classifyFailure(error);
        if (!failure.transient) {
          report('rejected', error);
          return { kind: 'rejected', status: failure.status };
        }
        const delay = retryDelays[attempt];
        if (delay === undefined) break;
        await sleep(delay);
      }
    }

    report('unavailable', lastError);
    return { kind: 'unavailable' };
  }

  return (user) => {
    const existing = inFlight.get(user.uid);
    if (existing) return existing;
    const promise = run(user).finally(() => {
      inFlight.delete(user.uid);
    });
    inFlight.set(user.uid, promise);
    return promise;
  };
}
