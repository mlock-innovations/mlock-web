import { describe, expect, it } from 'vitest';
import {
  BOOKING_RETRY_DELAYS_MS,
  MAX_WALLET_PAISE,
  MIN_TOPUP_PAISE,
  PHONE_MIN_BALANCE_PAISE,
  VERIFY_MAX_ATTEMPTS,
  VERIFY_POLL_MS,
} from '@/lib/money-flow/constants';

describe('money rules shared with the phone app and the server', () => {
  it('matches the server and the phone app', () => {
    expect(MIN_TOPUP_PAISE).toBe(5000);
    expect(MAX_WALLET_PAISE).toBe(200000);
    expect(PHONE_MIN_BALANCE_PAISE).toBe(10000);
    expect([...BOOKING_RETRY_DELAYS_MS]).toEqual([1500, 1500, 2000, 2500]);
  });

  it('checks for a credit for about 30 seconds', () => {
    expect(VERIFY_POLL_MS * VERIFY_MAX_ATTEMPTS).toBe(30_000);
  });

  it('keeps every amount a whole number of paise', () => {
    for (const value of [MIN_TOPUP_PAISE, MAX_WALLET_PAISE, PHONE_MIN_BALANCE_PAISE]) {
      expect(Number.isInteger(value)).toBe(true);
    }
  });
});
