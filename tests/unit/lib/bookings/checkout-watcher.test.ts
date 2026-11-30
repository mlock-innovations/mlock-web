import { describe, expect, it } from 'vitest';
import { createCheckoutWatcher } from '@/lib/bookings/checkout-watcher';
import type { ActiveBooking } from '@/lib/bookings/types';

const booking = (checkoutRequestedAt: string | null): ActiveBooking => ({
  id: 'b-1',
  invoiceNumber: 'INV-1',
  status: 'active',
  scheduledEnd: '2026-11-03T10:55:00.000Z',
  actualStart: null,
  durationMinutes: 60,
  finalAmountPaise: 6000,
  paymentGateway: 'wallet',
  stationId: 's-1',
  lockerId: 'l-1',
  doorStatus: 'closed',
  doorEverOpened: true,
  phoneStored: false,
  checkoutRequestedAt,
  doorCloseFreeMinutes: 5,
  serverOffsetMs: 0,
});

describe('createCheckoutWatcher: the booking is finished when it vanishes after checkout was asked for', () => {
  it('says "finished" once, when a booking in checkout is no longer there', () => {
    const watcher = createCheckoutWatcher();
    expect(watcher.observe(booking('2026-11-03T10:30:00.000Z'))).toBeNull();
    expect(watcher.observe(null)).toBe('finished');
    expect(watcher.observe(null)).toBeNull();
  });

  it('says nothing when there was no booking in checkout before', () => {
    const watcher = createCheckoutWatcher();
    expect(watcher.observe(null)).toBeNull();
    expect(watcher.observe(booking(null))).toBeNull();
    expect(watcher.observe(null)).toBeNull();
  });

  it('does not take "not known" (still loading, or the last look failed) for "gone", and keeps waiting', () => {
    const watcher = createCheckoutWatcher();
    watcher.observe(booking('2026-11-03T10:30:00.000Z'));
    expect(watcher.observe(undefined)).toBeNull();
    expect(watcher.observe(booking('2026-11-03T10:30:00.000Z'))).toBeNull();
    expect(watcher.observe(null)).toBe('finished');
  });

  it('can finish again for a later booking', () => {
    const watcher = createCheckoutWatcher();
    watcher.observe(booking('2026-11-03T10:30:00.000Z'));
    expect(watcher.observe(null)).toBe('finished');
    watcher.observe(booking('2026-11-03T12:30:00.000Z'));
    expect(watcher.observe(null)).toBe('finished');
  });
});
