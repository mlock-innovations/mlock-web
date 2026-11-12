import type { BookingFailure } from '@/lib/money-flow/booking-errors';

const TAKEN_CODES: ReadonlySet<string> = new Set(['LOCKER_UNAVAILABLE', 'LOCKER_NOT_FOUND']);

/**
 * True when the booking failed because someone else has the locker. A dropped connection never counts: the
 * answer was not received, so nothing is known about the locker.
 */
export function isLockerTaken(failure: BookingFailure): boolean {
  return failure.kind === 'server' && failure.code !== null && TAKEN_CODES.has(failure.code);
}
