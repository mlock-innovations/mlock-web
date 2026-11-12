import { afterEach, describe, expect, it, vi } from 'vitest';
import { getRazorpayKeyId } from '@/lib/payments/razorpay-env';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('getRazorpayKeyId', () => {
  it('reads the key from the environment setting', () => {
    vi.stubEnv('NEXT_PUBLIC_RAZORPAY_KEY_ID', 'rzp_test_abc123');
    expect(getRazorpayKeyId()).toBe('rzp_test_abc123');
  });

  it('stops with a clear message when the setting is empty', () => {
    vi.stubEnv('NEXT_PUBLIC_RAZORPAY_KEY_ID', '');
    expect(() => getRazorpayKeyId()).toThrow(/NEXT_PUBLIC_RAZORPAY_KEY_ID is not set/);
  });
});
