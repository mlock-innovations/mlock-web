import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { DEFAULT_RESEND_SECONDS, parseEmailProfile, parseSendCodeResult } from '@/lib/email-verification/parse';

describe('parseEmailProfile', () => {
  it('reads the email and that it is verified', () => {
    expect(parseEmailProfile({ email: 'a@b.com', emailVerified: true })).toEqual({ email: 'a@b.com', verified: true });
  });

  it('reads an email that is not verified yet', () => {
    expect(parseEmailProfile({ email: 'a@b.com', emailVerified: false })).toEqual({ email: 'a@b.com', verified: false });
  });

  it('counts as verified only when the server says exactly true', () => {
    expect(parseEmailProfile({ email: 'a@b.com' }).verified).toBe(false);
    expect(parseEmailProfile({ email: 'a@b.com', emailVerified: 'true' }).verified).toBe(false);
    expect(parseEmailProfile({ email: 'a@b.com', emailVerified: 1 }).verified).toBe(false);
  });

  it('reads a missing or null email as no email', () => {
    expect(parseEmailProfile({ email: null, emailVerified: false }).email).toBeNull();
    expect(parseEmailProfile({ emailVerified: false }).email).toBeNull();
  });

  it('refuses an answer that is not a user at all', () => {
    for (const bad of [null, undefined, 'user', 42, []]) {
      let failure: unknown;
      try {
        parseEmailProfile(bad);
      } catch (error) {
        failure = error;
      }
      expect(failure).toBeInstanceOf(ApiError);
      expect((failure as ApiError).status).toBe(502);
    }
  });
});

describe('parseSendCodeResult', () => {
  it('reads how many seconds to wait before another code', () => {
    expect(parseSendCodeResult({ sent: true, retryAfterSeconds: 45 })).toEqual({ retryAfterSeconds: 45 });
  });

  it('uses the usual wait when the server does not say, or says something unusable', () => {
    expect(DEFAULT_RESEND_SECONDS).toBe(60);
    for (const bad of [{}, { retryAfterSeconds: 0 }, { retryAfterSeconds: -5 }, { retryAfterSeconds: 1.5 }, { retryAfterSeconds: 99999 }, { retryAfterSeconds: '30' }, { retryAfterSeconds: null }]) {
      expect(parseSendCodeResult(bad)).toEqual({ retryAfterSeconds: DEFAULT_RESEND_SECONDS });
    }
  });

  it('never refuses: the email was already sent, so an unreadable answer still gives the usual wait', () => {
    for (const bad of [null, undefined, 'sent', 7, []]) {
      expect(parseSendCodeResult(bad)).toEqual({ retryAfterSeconds: DEFAULT_RESEND_SECONDS });
    }
  });
});
