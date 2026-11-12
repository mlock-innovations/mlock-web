import { describe, expect, it } from 'vitest';
import { isEmailVerified, shouldShowEmailReminder } from '@/lib/email-verification/reminder';

describe('shouldShowEmailReminder', () => {
  it('shows the reminder when there is an email and it is not verified', () => {
    expect(shouldShowEmailReminder({ email: 'a@b.com', emailVerified: false })).toBe(true);
  });

  it('hides it once the email is verified', () => {
    expect(shouldShowEmailReminder({ email: 'a@b.com', emailVerified: true })).toBe(false);
  });

  it('hides it when the server did not say whether the email is verified', () => {
    expect(shouldShowEmailReminder({ email: 'a@b.com' })).toBe(false);
  });

  it('hides it when there is no email to verify', () => {
    expect(shouldShowEmailReminder({ email: null, emailVerified: false })).toBe(false);
    expect(shouldShowEmailReminder({ emailVerified: false })).toBe(false);
    expect(shouldShowEmailReminder({ email: '', emailVerified: false })).toBe(false);
  });

  it('hides it while the profile has not loaded', () => {
    expect(shouldShowEmailReminder(undefined)).toBe(false);
  });
});

describe('isEmailVerified', () => {
  it('is true only when the server says exactly true', () => {
    expect(isEmailVerified({ email: 'a@b.com', emailVerified: true })).toBe(true);
    expect(isEmailVerified({ email: 'a@b.com', emailVerified: false })).toBe(false);
    expect(isEmailVerified({ email: 'a@b.com' })).toBe(false);
    expect(isEmailVerified(undefined)).toBe(false);
  });

  it('is false when there is no email, even if the flag says true', () => {
    expect(isEmailVerified({ email: null, emailVerified: true })).toBe(false);
  });
});
