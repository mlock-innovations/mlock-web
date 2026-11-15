import { describe, expect, it } from 'vitest';
import {
  bannerLevel,
  formatClock,
  remainingSecondsAt,
  summariseActiveBooking,
  type ActiveBookingResponse,
} from '@/lib/active-booking';

const NOW = Date.parse('2026-01-01T00:30:00.000Z');

function booking(overrides: Partial<ActiveBookingResponse> = {}): ActiveBookingResponse {
  return {
    id: 'b1',
    invoice_number: 'INV-100',
    status: 'active',
    scheduled_end: '2026-01-01T03:00:00.000Z',
    actual_start: '2026-01-01T00:00:00.000Z',
    duration_minutes: 60,
    ...overrides,
  };
}

describe('summariseActiveBooking', () => {
  it('returns nothing when there is no booking', () => {
    expect(summariseActiveBooking(null, NOW)).toBeNull();
  });

  it('ignores a booking that is still waiting for payment', () => {
    expect(summariseActiveBooking(booking({ status: 'pending' }), NOW)).toBeNull();
  });

  it('ends the booking one duration after the locker was actually opened', () => {
    const summary = summariseActiveBooking(booking(), NOW);
    expect(summary?.reference).toBe('INV-100');
    expect(summary?.id).toBe('b1');
    expect(summary?.expiresAtMs).toBe(Date.parse('2026-01-01T01:00:00.000Z'));
  });

  it('falls back to the scheduled end when the locker has not been opened yet', () => {
    const summary = summariseActiveBooking(booking({ actual_start: null }), NOW);
    expect(summary?.expiresAtMs).toBe(Date.parse('2026-01-01T03:00:00.000Z'));
  });

  it('measures how far the server clock is from this device clock', () => {
    const summary = summariseActiveBooking(booking({ server_time: '2026-01-01T00:30:05.000Z' }), NOW);
    expect(summary?.serverOffsetMs).toBe(5000);
  });

  it('gives up on a booking whose times cannot be read', () => {
    expect(summariseActiveBooking(booking({ actual_start: null, scheduled_end: 'not a date' }), NOW)).toBeNull();
  });
});

describe('remainingSecondsAt', () => {
  it('counts the whole seconds left until the booking ends', () => {
    const summary = summariseActiveBooking(booking(), NOW);
    expect(summary && remainingSecondsAt(summary, NOW)).toBe(1800);
  });

  it('uses the server clock when this device clock is wrong', () => {
    const summary = summariseActiveBooking(booking({ server_time: '2026-01-01T00:40:00.000Z' }), NOW);
    expect(summary && remainingSecondsAt(summary, NOW)).toBe(1200);
  });

  it('goes negative once the booking is over', () => {
    const summary = summariseActiveBooking(booking(), NOW);
    expect(summary && remainingSecondsAt(summary, NOW + 1_860_000)).toBe(-60);
  });
});

describe('bannerLevel', () => {
  it.each([
    [3601, 'normal'],
    [1801, 'normal'],
    [1800, 'expiringSoon'],
    [601, 'expiringSoon'],
    [600, 'urgent'],
    [0, 'urgent'],
    [-30, 'urgent'],
  ])('treats %s seconds left as %s', (seconds, level) => {
    expect(bannerLevel(seconds)).toBe(level);
  });
});

describe('formatClock', () => {
  it.each([
    [0, '00:00:00'],
    [59, '00:00:59'],
    [61, '00:01:01'],
    [3661, '01:01:01'],
    [-75, '00:01:15'],
    [36000, '10:00:00'],
  ])('shows %s seconds as %s', (seconds, text) => {
    expect(formatClock(seconds)).toBe(text);
  });
});
