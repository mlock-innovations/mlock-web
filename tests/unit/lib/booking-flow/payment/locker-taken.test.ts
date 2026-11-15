import { describe, expect, it } from 'vitest';
import { isLockerTaken } from '@/lib/booking-flow/payment/locker-taken';
import type { BookingFailure } from '@/lib/money-flow/booking-errors';

const failure = (code: string | null, kind: BookingFailure['kind'] = 'server'): BookingFailure => ({
  kind,
  message: null,
  code,
  outcomeUnknown: false,
});

describe('isLockerTaken: did the booking fail because someone else has the locker', () => {
  it.each(['LOCKER_UNAVAILABLE', 'LOCKER_NOT_FOUND'])('says yes for %s', (code) => {
    expect(isLockerTaken(failure(code))).toBe(true);
  });

  it.each(['STATION_CLOSED', 'OUTSTANDING_DUES', 'VALIDATION_ERROR', 'INTERNAL'])('says no for %s', (code) => {
    expect(isLockerTaken(failure(code))).toBe(false);
  });

  it('says no when the server gave no code', () => {
    expect(isLockerTaken(failure(null))).toBe(false);
  });

  it('says no for a dropped connection, even if a code is present', () => {
    expect(isLockerTaken(failure('LOCKER_UNAVAILABLE', 'connection-dropped'))).toBe(false);
  });
});
