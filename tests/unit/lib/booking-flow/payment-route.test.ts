import { describe, expect, it } from 'vitest';
import { paymentHref } from '@/lib/booking-flow/payment-route';
import type { LockerSelection } from '@/lib/booking-flow/selection';

const selection: LockerSelection = {
  stationId: 's-1',
  lockerId: 'l-1',
  lockerNumber: 'A1',
  lockerSize: 'small',
  lockerName: 'Small',
};

function parse(href: string): { path: string; values: Record<string, string> } {
  const [path = '', query = ''] = href.split('?');
  return { path, values: Object.fromEntries(new URLSearchParams(query)) };
}

describe('paymentHref', () => {
  it('carries the locker, the length, and whether a phone is going in', () => {
    expect(parse(paymentHref({ selection, durationMinutes: 90, hasPhone: true, couponCode: null }))).toEqual({
      path: '/booking/payment',
      values: { ...selection, durationMinutes: '90', hasPhone: 'true' },
    });
  });
  it('adds the coupon only when there is one', () => {
    const withCoupon = parse(paymentHref({ selection, durationMinutes: 60, hasPhone: false, couponCode: 'SAVE 10&X' }));
    expect(withCoupon.values['couponCode']).toBe('SAVE 10&X');
    expect(withCoupon.values['hasPhone']).toBe('false');
    expect(paymentHref({ selection, durationMinutes: 60, hasPhone: false, couponCode: null })).not.toMatch(/coupon/i);
  });
  it('never puts a price in the address, so nobody can change what they pay by editing it', () => {
    const href = paymentHref({ selection, durationMinutes: 60, hasPhone: false, couponCode: 'X' });
    expect(href).not.toMatch(/amount|price|total|paise/i);
  });
});
