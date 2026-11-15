export type SignInProblemKind =
  | 'invalid-phone'
  | 'rate-limited'
  | 'network'
  | 'check-failed'
  | 'storage-blocked'
  | 'account-disabled'
  | 'send-failed'
  | 'code-wrong'
  | 'code-expired'
  | 'verify-failed'
  | 'rejected'
  | 'unavailable';

export interface SignInProblem {
  readonly kind: SignInProblemKind;
  /** Plain words for the person: what happened and what to do. Never raw Firebase text. */
  readonly message: string;
}

// All wording for the sign-in flow lives here, in one place, so it can later be swapped for translations.
const MESSAGES: Readonly<Record<SignInProblemKind, string>> = {
  'invalid-phone': 'That mobile number is not valid. Check it and try again.',
  'rate-limited': 'Too many attempts. Please wait a few minutes and try again.',
  network: 'Could not reach the sign-in service. Check your internet connection and try again.',
  'check-failed': 'We could not confirm this request came from a real browser. Reload the page and try again.',
  'storage-blocked': 'This browser is blocking site storage, which sign-in needs. Allow site data or try another browser.',
  'account-disabled': 'This account has been disabled. Please contact support.',
  'send-failed': 'Failed to send OTP. Please try again in a moment.',
  'code-wrong': 'That code is not correct. Check it and try again.',
  'code-expired': 'That code has expired. Go back and request a new one.',
  'verify-failed': 'Could not verify the code. Please try again.',
  rejected: 'We could not sign you in with this account. Please contact support.',
  unavailable: 'MLock is not reachable right now. Please try again in a moment.',
};

export const SESSION_ENDED_MESSAGE =
  'You were signed out because your session ended, for example because your account was used on another device. Please sign in again.';

// Firebase error codes, checked against the installed @firebase/auth.
const SEND_KIND_BY_CODE: ReadonlyMap<string, SignInProblemKind> = new Map<string, SignInProblemKind>([
  ['auth/invalid-phone-number', 'invalid-phone'],
  ['auth/missing-phone-number', 'invalid-phone'],
  ['auth/too-many-requests', 'rate-limited'],
  ['auth/quota-exceeded', 'rate-limited'],
  ['auth/network-request-failed', 'network'],
  ['auth/timeout', 'network'],
  ['auth/captcha-check-failed', 'check-failed'],
  ['auth/invalid-app-credential', 'check-failed'],
  ['auth/invalid-recaptcha-token', 'check-failed'],
  ['auth/app-not-authorized', 'check-failed'],
  ['auth/missing-client-type', 'check-failed'],
  ['auth/web-storage-unsupported', 'storage-blocked'],
  ['auth/user-disabled', 'account-disabled'],
]);

const VERIFY_KIND_BY_CODE: ReadonlyMap<string, SignInProblemKind> = new Map<string, SignInProblemKind>([
  ['auth/invalid-verification-code', 'code-wrong'],
  ['auth/missing-verification-code', 'code-wrong'],
  ['auth/code-expired', 'code-expired'],
  ['auth/invalid-verification-id', 'code-expired'],
  ['auth/too-many-requests', 'rate-limited'],
  ['auth/network-request-failed', 'network'],
  ['auth/timeout', 'network'],
  ['auth/user-disabled', 'account-disabled'],
]);

function readCode(failure: unknown): string | null {
  if (typeof failure !== 'object' || failure === null) return null;
  const code = (failure as { code?: unknown }).code;
  return typeof code === 'string' ? code : null;
}

function problem(kind: SignInProblemKind): SignInProblem {
  return { kind, message: MESSAGES[kind] };
}

/** A failure while asking Firebase to send the one-time password. */
export function describeSendFailure(failure: unknown): SignInProblem {
  const code = readCode(failure);
  return problem((code !== null ? SEND_KIND_BY_CODE.get(code) : undefined) ?? 'send-failed');
}

/** A failure while checking the one-time password the person typed. */
export function describeVerifyFailure(failure: unknown): SignInProblem {
  const code = readCode(failure);
  return problem((code !== null ? VERIFY_KIND_BY_CODE.get(code) : undefined) ?? 'verify-failed');
}

/** The one-time password was right, but MLock's server did not give us a session. */
export function describeExchangeFailure(result: { readonly kind: 'rejected' | 'unavailable' }): SignInProblem {
  return problem(result.kind);
}

/** The number typed is not a valid Indian mobile number. Checked before Firebase is contacted. */
export function describeInvalidPhone(): SignInProblem {
  return problem('invalid-phone');
}
