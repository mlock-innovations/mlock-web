import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { overtimePaidPaise, parseBookingEvents } from '@/lib/bookings/parse-booking-events';

const event = (changes: Record<string, unknown> = {}): Record<string, unknown> => ({
  id: 'e-1',
  event_type: 'booking_confirmed',
  from_status: null,
  to_status: 'active',
  triggered_by: 'user',
  metadata: { invoice_number: 'INV-1' },
  created_at: '2026-11-03T09:55:01.000Z',
  ...changes,
});

describe('parseBookingEvents', () => {
  it('reads the events of a booking answer, in the order the server sent them', () => {
    const events = parseBookingEvents({ booking: {}, events: [event(), event({ id: 'e-2', event_type: 'door_opened', from_status: 'active', to_status: 'active', metadata: null })] });
    expect(events).toEqual([
      { id: 'e-1', eventType: 'booking_confirmed', fromStatus: null, toStatus: 'active', triggeredBy: 'user', metadata: { invoice_number: 'INV-1' }, createdAt: '2026-11-03T09:55:01.000Z' },
      { id: 'e-2', eventType: 'door_opened', fromStatus: 'active', toStatus: 'active', triggeredBy: 'user', metadata: null, createdAt: '2026-11-03T09:55:01.000Z' },
    ]);
  });

  it('answers an empty list when there are no events yet', () => {
    expect(parseBookingEvents({ booking: {}, events: [] })).toEqual([]);
  });

  it('leaves out an event it cannot read, and keeps the rest', () => {
    const events = parseBookingEvents({
      booking: {},
      events: [event(), event({ id: '' }), event({ event_type: 7 }), event({ created_at: 'never' }), event({ id: 'e-9' })],
    });
    expect(events.map((e) => e.id)).toEqual(['e-1', 'e-9']);
  });

  it('shows missing optional parts as empty rather than refusing the event', () => {
    const [only] = parseBookingEvents({ booking: {}, events: [event({ from_status: undefined, to_status: 5, triggered_by: undefined, metadata: 'text' })] });
    expect(only).toMatchObject({ fromStatus: null, toStatus: null, triggeredBy: '', metadata: null });
  });

  it('refuses an answer that has no list of events', () => {
    expect(() => parseBookingEvents(null)).toThrow(ApiError);
    expect(() => parseBookingEvents({ booking: {} })).toThrow(ApiError);
    expect(() => parseBookingEvents({ events: 'none' })).toThrow(ApiError);
  });
});

describe('overtimePaidPaise', () => {
  const paid = (amount: unknown) => parseBookingEvents({ events: [event({ event_type: 'overtime_payment_succeeded', metadata: { amount_paise: amount } })] });

  it('is the amount of the overtime payment event', () => {
    expect(overtimePaidPaise(paid(1500))).toBe(1500);
  });

  it('is 0 when there was no overtime payment', () => {
    expect(overtimePaidPaise(parseBookingEvents({ events: [event()] }))).toBe(0);
    expect(overtimePaidPaise([])).toBe(0);
  });

  it('is 0, never a guess, when the amount cannot be trusted', () => {
    expect(overtimePaidPaise(paid('1500'))).toBe(0);
    expect(overtimePaidPaise(paid(15.5))).toBe(0);
    expect(overtimePaidPaise(paid(-1))).toBe(0);
    expect(overtimePaidPaise(paid(undefined))).toBe(0);
  });
});
