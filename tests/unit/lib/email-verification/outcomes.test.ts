import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { sendFailureOutcome, verifyFailureOutcome } from '@/lib/email-verification/outcomes';

const failure = (status: number, message: string, code: string): ApiError =>
  new ApiError(status, message, undefined, { code });

describe('sendFailureOutcome', () => {
  it('sends the person to the code boxes when a code was just sent', () => {
    expect(sendFailureOutcome(failure(429, 'Please wait 30 seconds before requesting another code.', 'EMAIL_CODE_COOLDOWN'))).toEqual({
      kind: 'cooldown',
      message: 'Please wait 30 seconds before requesting another code.',
    });
  });

  it('recognises an email that is already verified', () => {
    expect(sendFailureOutcome(failure(409, 'This email is already verified.', 'EMAIL_ALREADY_VERIFIED')).kind).toBe('already-verified');
  });

  it('shows the server sentence for every other failure', () => {
    for (const code of ['EMAIL_NOT_SET', 'EMAIL_CODE_LIMIT', 'EMAIL_SEND_FAILED', 'USER_NOT_FOUND', 'NETWORK_UNAVAILABLE', 'UNKNOWN_ERROR']) {
      expect(sendFailureOutcome(failure(500, 'Some sentence.', code))).toEqual({ kind: 'show', message: 'Some sentence.' });
    }
  });

  it('uses no sentence of its own for a failure that is not an ApiError', () => {
    expect(sendFailureOutcome(new Error('boom'))).toEqual({ kind: 'show', message: null });
    expect(sendFailureOutcome('boom')).toEqual({ kind: 'show', message: null });
  });
});

describe('verifyFailureOutcome', () => {
  it('lets the person try again after a wrong code', () => {
    expect(verifyFailureOutcome(failure(400, 'Incorrect code. 3 attempts left.', 'EMAIL_CODE_INVALID'))).toEqual({
      kind: 'retry',
      message: 'Incorrect code. 3 attempts left.',
    });
  });

  it('says a new code is needed when the code expired or is locked', () => {
    expect(verifyFailureOutcome(failure(400, 'This code has expired. Please request a new one.', 'EMAIL_CODE_EXPIRED')).kind).toBe('request-new');
    expect(verifyFailureOutcome(failure(429, 'Too many wrong attempts. Please request a new code.', 'EMAIL_CODE_LOCKED')).kind).toBe('request-new');
  });

  it('shows the server sentence for every other failure', () => {
    for (const code of ['USER_NOT_FOUND', 'NETWORK_UNAVAILABLE', 'REQUEST_TIMEOUT', 'UNKNOWN_ERROR']) {
      expect(verifyFailureOutcome(failure(500, 'Some sentence.', code))).toEqual({ kind: 'show', message: 'Some sentence.' });
    }
  });

  it('uses no sentence of its own for a failure that is not an ApiError', () => {
    expect(verifyFailureOutcome(new Error('boom'))).toEqual({ kind: 'show', message: null });
  });
});

describe('codes that only look like known ones', () => {
  it('treats names every object inherits as unknown codes, so the sentence is simply shown', () => {
    for (const code of ['constructor', 'toString', 'hasOwnProperty', '__proto__']) {
      expect(sendFailureOutcome(failure(500, 'Some sentence.', code))).toEqual({ kind: 'show', message: 'Some sentence.' });
      expect(verifyFailureOutcome(failure(500, 'Some sentence.', code))).toEqual({ kind: 'show', message: 'Some sentence.' });
    }
  });
});
