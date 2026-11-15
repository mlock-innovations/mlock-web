import { describe, expect, it } from 'vitest';
import { bookingGate, canChooseLocker, isStationOpen } from '@/lib/money-flow/booking-gates/booking-gate';
import type { Check } from '@/lib/money-flow/booking-gates/booking-gate';

const now = new Date(2026, 10, 2, 15, 0);
const open = { status: 'active', operatingHours: { monday: { open: '09:00', close: '21:00' } } };
const closedHours = { status: 'active', operatingHours: { monday: { open: '09:00', close: '12:00' } } };
const gate = (station = open, activeBooking: Check = 'no', pendingDue: Check = 'no') =>
  bookingGate({ station, activeBooking, pendingDue, now });

describe('bookingGate', () => {
  it('is ok for an open station when nothing blocks the person', () => {
    expect(gate()).toEqual({ kind: 'ok' });
  });

  it('blocks a station under maintenance, and one that is inactive', () => {
    expect(gate({ ...open, status: 'maintenance' })).toEqual({ kind: 'maintenance' });
    expect(gate({ ...open, status: 'inactive' })).toEqual({ kind: 'inactive' });
  });

  it('blocks an active station that is outside its hours', () => {
    expect(gate(closedHours)).toEqual({ kind: 'closed' });
  });

  it('blocks a person who already has a booking, and one who owes a charge', () => {
    expect(gate(open, 'yes')).toEqual({ kind: 'active-booking' });
    expect(gate(open, 'no', 'yes')).toEqual({ kind: 'pending-due' });
  });

  it('checks in the phone app order: status, hours, booking, then charges', () => {
    expect(gate({ ...open, status: 'maintenance' }, 'yes', 'yes')).toEqual({ kind: 'maintenance' });
    expect(gate({ ...closedHours, status: 'inactive' }, 'yes', 'yes')).toEqual({ kind: 'inactive' });
    expect(gate(closedHours, 'yes', 'yes')).toEqual({ kind: 'closed' });
    expect(gate(open, 'yes', 'yes')).toEqual({ kind: 'active-booking' });
  });

  it('is unverified, not ok, while the booking or charges check is not known', () => {
    expect(gate(open, 'unknown')).toEqual({ kind: 'unverified' });
    expect(gate(open, 'no', 'unknown')).toEqual({ kind: 'unverified' });
  });

  it('still reports a known block while the other check is not known', () => {
    expect(gate(open, 'yes', 'unknown')).toEqual({ kind: 'active-booking' });
    expect(gate(open, 'unknown', 'yes')).toEqual({ kind: 'pending-due' });
    expect(gate({ ...open, status: 'maintenance' }, 'unknown', 'unknown')).toEqual({ kind: 'maintenance' });
  });
});

describe('isStationOpen', () => {
  it('needs an active station inside its hours', () => {
    expect(isStationOpen(open, now)).toBe(true);
    expect(isStationOpen(closedHours, now)).toBe(false);
  });
  it('is closed for maintenance or inactive stations whatever the hours say', () => {
    expect(isStationOpen({ ...open, status: 'maintenance' }, now)).toBe(false);
    expect(isStationOpen({ ...open, status: 'inactive' }, now)).toBe(false);
  });
});

describe('canChooseLocker', () => {
  it('is true with lockers free at an open station', () => {
    expect(canChooseLocker({ station: open, totalAvailable: 3, now })).toBe(true);
  });
  it.each([[null], [0]])('is false when the free lockers are %j', (totalAvailable) => {
    expect(canChooseLocker({ station: open, totalAvailable, now })).toBe(false);
  });
  it('is false at a closed station', () => {
    expect(canChooseLocker({ station: closedHours, totalAvailable: 3, now })).toBe(false);
    expect(canChooseLocker({ station: { ...open, status: 'maintenance' }, totalAvailable: 3, now })).toBe(false);
  });
});
