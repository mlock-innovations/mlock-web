import { describe, expect, it } from 'vitest';
import { applyDoorChange } from '@/lib/bookings/apply-door-change';
import type { ActiveBooking } from '@/lib/bookings/types';

const cached: ActiveBooking = {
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
  doorEverOpened: false,
  phoneStored: false,
  checkoutRequestedAt: null,
  doorCloseFreeMinutes: 5,
  serverOffsetMs: 0,
};

describe('applyDoorChange', () => {
  it('puts the reported door state into the cached booking and leaves everything else as it was', () => {
    expect(applyDoorChange(cached, 'b-1', { doorStatus: 'open', doorEverOpened: true })).toEqual({ ...cached, doorStatus: 'open', doorEverOpened: true });
  });

  it('hands back the same object when nothing changed, so nothing re-renders', () => {
    expect(applyDoorChange(cached, 'b-1', { doorStatus: 'closed', doorEverOpened: false })).toBe(cached);
  });

  it('leaves a different booking alone', () => {
    expect(applyDoorChange(cached, 'other', { doorStatus: 'open', doorEverOpened: true })).toBe(cached);
  });

  it('leaves "no booking" and "not cached yet" as they are', () => {
    expect(applyDoorChange(null, 'b-1', { doorStatus: 'open', doorEverOpened: true })).toBeNull();
    expect(applyDoorChange(undefined, 'b-1', { doorStatus: 'open', doorEverOpened: true })).toBeUndefined();
  });
});
