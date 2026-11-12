import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { parseLockerDetail } from '@/lib/bookings/parse-locker-detail';
import { FAST_POLL_MS, LIVE_POLL_MS, bookingPollMs } from '@/lib/bookings/poll-interval';

function refusal(run: () => unknown): unknown {
  try {
    run();
  } catch (error) {
    return error;
  }
  return undefined;
}

describe('bookingPollMs', () => {
  it('polls slowly, as a safety net only, while the live connection is up and there is a booking', () => {
    expect(LIVE_POLL_MS).toBe(60_000);
    expect(bookingPollMs('live', true)).toBe(LIVE_POLL_MS);
  });

  it.each(['connecting', 'reconnecting', 'closed'] as const)('polls fast while the connection is %s', (state) => {
    expect(FAST_POLL_MS).toBe(5_000);
    expect(bookingPollMs(state, true)).toBe(FAST_POLL_MS);
  });

  it('polls fast when there is no booking, because that is how a new booking is noticed', () => {
    expect(bookingPollMs('live', false)).toBe(FAST_POLL_MS);
  });
});

describe('parseLockerDetail', () => {
  it('reads the locker out of the answer', () => {
    expect(parseLockerDetail({ locker: { lockerNumber: 'A12', displayName: 'Locker A12', size: 'medium', id: 'l-1' } })).toEqual({
      lockerNumber: 'A12',
      displayName: 'Locker A12',
      size: 'medium',
    });
  });

  it('takes details that are missing or not text as empty, since they are only shown', () => {
    expect(parseLockerDetail({ locker: { lockerNumber: 12, size: null } })).toEqual({ lockerNumber: '', displayName: '', size: '' });
  });

  it.each([
    ['nothing', undefined],
    ['null', null],
    ['text', 'x'],
    ['a list', [1]],
    ['no locker', {}],
    ['a locker that is null', { locker: null }],
    ['a locker that is text', { locker: 'A12' }],
  ])('refuses an answer with %s', (_name, data) => {
    const error = refusal(() => parseLockerDetail(data));
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 502 });
  });
});
