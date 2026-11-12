import { describe, expect, it } from 'vitest';
import { readRazorpayKeyId } from '@/lib/payments/read-razorpay-key-id';

describe('readRazorpayKeyId', () => {
  it('accepts a test key and a live key', () => {
    expect(readRazorpayKeyId('rzp_test_Sxwunv6dR0TAWD')).toBe('rzp_test_Sxwunv6dR0TAWD');
    expect(readRazorpayKeyId('rzp_live_AbCd1234')).toBe('rzp_live_AbCd1234');
  });

  it('trims stray spaces', () => {
    expect(readRazorpayKeyId('  rzp_test_abc123  ')).toBe('rzp_test_abc123');
  });

  it.each([undefined, '', '   '])('stops with a clear message when it is missing (%j)', (raw) => {
    expect(() => readRazorpayKeyId(raw)).toThrow(/NEXT_PUBLIC_RAZORPAY_KEY_ID is not set/);
  });

  it.each(['abc', 'rzp_test_', 'rzp_prod_abc', 'rzp_test_abc def', 'key_rzp_test_abc'])(
    'refuses something that is not a Razorpay key id (%s)',
    (raw) => {
      expect(() => readRazorpayKeyId(raw)).toThrow(/not a Razorpay key id/);
    },
  );

  it('never repeats the value in its message', () => {
    let message = '';
    try {
      readRazorpayKeyId('secret-looking-value');
    } catch (error) {
      message = error instanceof Error ? error.message : '';
    }
    expect(message).not.toBe('');
    expect(message).not.toContain('secret-looking-value');
  });
});
