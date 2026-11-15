import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { parsePriceEstimate } from '@/lib/money-flow/pricing/parse-estimate';

const valid = {
  locker_size: 'medium',
  duration_minutes: 60,
  base_amount_paise: 3000,
  subtotal_paise: 3000,
  coupon_discount_paise: 500,
  coupon_code: 'SAVE5',
  total_paise: 2500,
};

describe('parsePriceEstimate', () => {
  it('reads a good answer', () => {
    expect(parsePriceEstimate(valid)).toEqual({
      lockerSize: 'medium',
      durationMinutes: 60,
      baseAmountPaise: 3000,
      couponDiscountPaise: 500,
      couponCode: 'SAVE5',
      totalPaise: 2500,
    });
  });

  it.each([[undefined], [null], ['']])('treats a missing coupon (%j) as none', (coupon) => {
    expect(parsePriceEstimate({ ...valid, coupon_code: coupon }).couponCode).toBeNull();
  });

  it('accepts a free price of zero', () => {
    expect(parsePriceEstimate({ ...valid, total_paise: 0 }).totalPaise).toBe(0);
  });

  it.each([
    ['nothing', null],
    ['a list', []],
    ['no total', { ...valid, total_paise: undefined }],
    ['a total as text', { ...valid, total_paise: '2500' }],
    ['a total with a fraction', { ...valid, total_paise: 25.5 }],
    ['a negative total', { ...valid, total_paise: -1 }],
    ['no base amount', { ...valid, base_amount_paise: undefined }],
    ['no discount', { ...valid, coupon_discount_paise: undefined }],
    ['no duration', { ...valid, duration_minutes: undefined }],
    ['a duration of 0', { ...valid, duration_minutes: 0 }],
  ])('refuses %s, so a wrong price is never shown', (_label, data) => {
    expect(() => parsePriceEstimate(data)).toThrow(ApiError);
  });
});
