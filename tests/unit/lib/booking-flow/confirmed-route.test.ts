import { describe, expect, it } from 'vitest';
import { confirmedHref } from '@/lib/booking-flow/confirmed-route';

describe('confirmedHref', () => {
  it('points at the confirmed page for that booking', () => {
    expect(confirmedHref('b-1')).toBe('/booking/confirmed?bookingId=b-1');
  });
  it('writes an id safely so it can never change another part of the address', () => {
    expect(confirmedHref('a&b=c d')).toBe('/booking/confirmed?bookingId=a%26b%3Dc%20d');
  });
});
