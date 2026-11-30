import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { parseActiveBooking } from '@/lib/bookings/parse-active-booking';

const NOW = Date.parse('2026-11-03T10:00:00.000Z');

const answer = (changes: Record<string, unknown> = {}): Record<string, unknown> => ({
  id: 'b-1',
  invoice_number: 'MLK-2611-00010721',
  status: 'active',
  scheduled_start: '2026-11-03T09:55:00.000Z',
  scheduled_end: '2026-11-03T10:55:00.000Z',
  actual_start: '2026-11-03T09:56:00.000Z',
  duration_minutes: 60,
  final_amount_paise: 6000,
  payment_gateway: 'wallet',
  station_id: 's-1',
  locker_id: 'l-1',
  door_status: 'closed',
  door_ever_opened: false,
  phone_stored: true,
  checkout_requested_at: null,
  door_close_free_minutes: 5,
  server_time: '2026-11-03T10:00:05.000Z',
  ...changes,
});

function without(key: string): Record<string, unknown> {
  const copy = answer();
  delete copy[key];
  return copy;
}

describe('parseActiveBooking', () => {
  it('reads a full answer into the names the screen uses', () => {
    expect(parseActiveBooking(answer(), NOW)).toEqual({
      id: 'b-1',
      invoiceNumber: 'MLK-2611-00010721',
      status: 'active',
      scheduledEnd: '2026-11-03T10:55:00.000Z',
      actualStart: '2026-11-03T09:56:00.000Z',
      durationMinutes: 60,
      finalAmountPaise: 6000,
      paymentGateway: 'wallet',
      stationId: 's-1',
      lockerId: 'l-1',
      doorStatus: 'closed',
      doorEverOpened: false,
      phoneStored: true,
      checkoutRequestedAt: null,
      doorCloseFreeMinutes: 5,
      serverOffsetMs: 5000,
    });
  });

  it('says "no active booking" when the server has none', () => {
    expect(parseActiveBooking(null, NOW)).toBeNull();
    expect(parseActiveBooking(undefined, NOW)).toBeNull();
  });

  it('treats a booking still waiting for payment as no active booking', () => {
    expect(parseActiveBooking(answer({ status: 'pending' }), NOW)).toBeNull();
  });

  it('keeps a booking that has not started yet (actual start missing)', () => {
    const booking = parseActiveBooking(answer({ status: 'confirmed', actual_start: null }), NOW);
    expect(booking?.status).toBe('confirmed');
    expect(booking?.actualStart).toBeNull();
  });

  it('fills the optional fields when the server leaves them out', () => {
    const copy = answer();
    delete copy['phone_stored'];
    delete copy['checkout_requested_at'];
    delete copy['door_close_free_minutes'];
    delete copy['server_time'];
    const booking = parseActiveBooking(copy, NOW);
    expect(booking).toMatchObject({ phoneStored: false, checkoutRequestedAt: null, doorCloseFreeMinutes: null, serverOffsetMs: 0 });
  });

  it('reads an empty checkout time as "not requested"', () => {
    expect(parseActiveBooking(answer({ checkout_requested_at: '' }), NOW)?.checkoutRequestedAt).toBeNull();
  });

  it('keeps the time checkout was requested', () => {
    expect(parseActiveBooking(answer({ checkout_requested_at: '2026-11-03T10:30:00.000Z' }), NOW)?.checkoutRequestedAt).toBe('2026-11-03T10:30:00.000Z');
  });

  it('works out how far the server clock is from this device, and 0 for an unreadable server time', () => {
    expect(parseActiveBooking(answer({ server_time: '2026-11-03T09:59:00.000Z' }), NOW)?.serverOffsetMs).toBe(-60_000);
    expect(parseActiveBooking(answer({ server_time: 'not a date' }), NOW)?.serverOffsetMs).toBe(0);
  });

  it.each([
    ['id', without('id')],
    ['an empty id', answer({ id: '' })],
    ['invoice number', without('invoice_number')],
    ['status', without('status')],
    ['scheduled end', without('scheduled_end')],
    ['station id', without('station_id')],
    ['locker id', without('locker_id')],
    ['door status', without('door_status')],
    ['a door status that is neither open nor closed', answer({ door_status: 'ajar' })],
    ['whether the door was ever opened', without('door_ever_opened')],
    ['a door-opened flag that is text', answer({ door_ever_opened: 'false' })],
    ['an amount that is a fraction', answer({ final_amount_paise: 60.5 })],
    ['an amount that is text', answer({ final_amount_paise: '6000' })],
    ['a negative amount', answer({ final_amount_paise: -1 })],
    ['a duration of zero', answer({ duration_minutes: 0 })],
    ['a duration that is a fraction', answer({ duration_minutes: 60.5 })],
    ['a phone flag that is text', answer({ phone_stored: 'yes' })],
    ['a free-minutes value that is text', answer({ door_close_free_minutes: '5' })],
    ['a checkout time that is a number', answer({ checkout_requested_at: 123 })],
  ])('refuses an answer with a missing or unreadable %s, and does not guess', (_name, data) => {
    expect(() => parseActiveBooking(data, NOW)).toThrow(ApiError);
  });

  it('refuses an answer that is not an object', () => {
    expect(() => parseActiveBooking('booking', NOW)).toThrow(ApiError);
    expect(() => parseActiveBooking([answer()], NOW)).toThrow(ApiError);
  });
});
