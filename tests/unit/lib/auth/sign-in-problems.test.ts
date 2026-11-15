import { describe, expect, it } from 'vitest';
import {
  SESSION_ENDED_MESSAGE,
  describeExchangeFailure,
  describeSendFailure,
  describeVerifyFailure,
  type SignInProblemKind,
} from '@/lib/auth/sign-in-problems';

function firebaseError(code: string): Error {
  return Object.assign(new Error(`Firebase: Error (${code}).`), { code });
}

const sendCases: ReadonlyArray<readonly [string, SignInProblemKind]> = [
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
  ['auth/operation-not-allowed', 'send-failed'],
  ['auth/internal-error', 'send-failed'],
  ['auth/something-we-never-heard-of', 'send-failed'],
];

const verifyCases: ReadonlyArray<readonly [string, SignInProblemKind]> = [
  ['auth/invalid-verification-code', 'code-wrong'],
  ['auth/missing-verification-code', 'code-wrong'],
  ['auth/code-expired', 'code-expired'],
  ['auth/invalid-verification-id', 'code-expired'],
  ['auth/too-many-requests', 'rate-limited'],
  ['auth/network-request-failed', 'network'],
  ['auth/timeout', 'network'],
  ['auth/user-disabled', 'account-disabled'],
  ['auth/something-we-never-heard-of', 'verify-failed'],
];

describe('describeSendFailure', () => {
  it.each(sendCases)('%s is reported as %s', (code, kind) => {
    expect(describeSendFailure(firebaseError(code)).kind).toBe(kind);
  });

  it.each([null, undefined, 'a string', 42, {}, new Error('plain error without a code')])(
    'falls back to a safe message for an unrecognised failure (%s)',
    (failure) => {
      const problem = describeSendFailure(failure);
      expect(problem.kind).toBe('send-failed');
      expect(problem.message.length).toBeGreaterThan(0);
    },
  );

  it('uses the same wording as the mobile app for too many attempts', () => {
    expect(describeSendFailure(firebaseError('auth/too-many-requests')).message).toBe(
      'Too many attempts. Please wait a few minutes and try again.',
    );
  });
});

describe('describeVerifyFailure', () => {
  it.each(verifyCases)('%s is reported as %s', (code, kind) => {
    expect(describeVerifyFailure(firebaseError(code)).kind).toBe(kind);
  });

  it.each([null, undefined, 'a string', 42, {}, new Error('plain error without a code')])(
    'falls back to a safe message for an unrecognised failure (%s)',
    (failure) => {
      const problem = describeVerifyFailure(failure);
      expect(problem.kind).toBe('verify-failed');
      expect(problem.message.length).toBeGreaterThan(0);
    },
  );
});

describe('messages shown to people', () => {
  it('never contain Firebase wording or error codes', () => {
    const codes = [...sendCases, ...verifyCases].map(([code]) => code);
    for (const code of codes) {
      for (const problem of [describeSendFailure(firebaseError(code)), describeVerifyFailure(firebaseError(code))]) {
        expect(problem.message).not.toMatch(/firebase/i);
        expect(problem.message).not.toContain('auth/');
      }
    }
  });
});

describe('describeExchangeFailure', () => {
  it('tells the person to contact support when the server refuses the sign-in', () => {
    const problem = describeExchangeFailure({ kind: 'rejected' });
    expect(problem.kind).toBe('rejected');
    expect(problem.message).toMatch(/support/i);
  });

  it('says the service is not reachable when the server could not be used', () => {
    const problem = describeExchangeFailure({ kind: 'unavailable' });
    expect(problem.kind).toBe('unavailable');
    expect(problem.message).toMatch(/try again/i);
  });
});

describe('SESSION_ENDED_MESSAGE', () => {
  it('asks the person to sign in again', () => {
    expect(SESSION_ENDED_MESSAGE).toMatch(/sign in again/i);
  });
});
