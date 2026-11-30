import { describe, expect, it } from 'vitest';
import { bookingHeroFor } from '@/lib/bookings/hero-for-booking';
import type { ActiveBooking } from '@/lib/bookings/types';

const booking = (changes: Partial<ActiveBooking> = {}): ActiveBooking => ({
  id: 'b1',
  invoiceNumber: 'INV-1',
  status: 'active',
  scheduledEnd: '2026-11-03T11:00:00.000Z',
  actualStart: '2026-11-03T10:00:00.000Z',
  durationMinutes: 60,
  finalAmountPaise: 5000,
  paymentGateway: 'wallet',
  stationId: 's1',
  lockerId: 'l1',
  doorStatus: 'closed',
  doorEverOpened: true,
  phoneStored: false,
  checkoutRequestedAt: null,
  doorCloseFreeMinutes: 5,
  serverOffsetMs: 0,
  ...changes,
});

const at = (iso: string): number => Date.parse(iso);

describe('bookingHeroFor: the big number for a booking at a given moment', () => {
  it('counts down the booked time from the real start', () => {
    const hero = bookingHeroFor(booking(), at('2026-11-03T10:30:00.000Z'));
    expect(hero).toMatchObject({ kind: 'countdown', tone: 'normal', value: '00:30:00' });
  });

  it('uses the server clock, so a device clock that is wrong does not change the countdown', () => {
    // The server is one minute ahead of this device: one minute less is left.
    const hero = bookingHeroFor(booking({ serverOffsetMs: 60_000 }), at('2026-11-03T10:30:00.000Z'));
    expect(hero).toMatchObject({ kind: 'countdown', value: '00:29:00' });
  });

  it('shows overtime with a plus sign once the booked time is over', () => {
    const hero = bookingHeroFor(booking(), at('2026-11-03T11:05:00.000Z'));
    expect(hero).toMatchObject({ kind: 'countdown', tone: 'overtime', value: '+00:05:00' });
  });

  it('after checkout, counts the free minutes left to close the door', () => {
    const hero = bookingHeroFor(booking({ checkoutRequestedAt: '2026-11-03T11:00:00.000Z' }), at('2026-11-03T11:02:30.000Z'));
    expect(hero).toMatchObject({ kind: 'free-time', tone: 'warning', value: '02:30' });
  });

  it('after the free minutes, counts the extra time', () => {
    const hero = bookingHeroFor(booking({ checkoutRequestedAt: '2026-11-03T11:00:00.000Z' }), at('2026-11-03T11:07:00.000Z'));
    expect(hero).toMatchObject({ kind: 'extra-time', tone: 'overtime', value: '+02:00' });
  });

  it('uses the scheduled end when the booking has not started yet', () => {
    const hero = bookingHeroFor(booking({ actualStart: null }), at('2026-11-03T10:30:00.000Z'));
    expect(hero).toMatchObject({ kind: 'countdown', value: '00:30:00' });
  });

  it('knows from the booking whether the door is open', () => {
    const open = bookingHeroFor(booking({ checkoutRequestedAt: '2026-11-03T11:00:00.000Z', doorStatus: 'open' }), at('2026-11-03T11:01:00.000Z'));
    expect(open).toMatchObject({ kind: 'free-time', note: 'Take your belongings, then close the door.' });
  });
});
