import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import {
  COUPON_MAX_LENGTH,
  couponForBooking,
  couponState,
  couponToApply,
  invalidCouponMessage,
  normalizeCouponInput,
} from '@/lib/money-flow/pricing/coupon';
import type { PriceEstimate } from '@/lib/money-flow/pricing/types';

const estimate = (couponCode: string | null): PriceEstimate => ({
  lockerSize: 'medium',
  durationMinutes: 60,
  baseAmountPaise: 3000,
  couponDiscountPaise: couponCode ? 500 : 0,
  couponCode,
  totalPaise: couponCode ? 2500 : 3000,
});

describe('normalizeCouponInput', () => {
  it('makes capital letters and keeps at most 50 characters', () => {
    expect(normalizeCouponInput('save10')).toBe('SAVE10');
    expect(normalizeCouponInput('a'.repeat(80))).toBe('A'.repeat(COUPON_MAX_LENGTH));
  });
});

describe('couponToApply', () => {
  it('trims and capitalises the code', () => {
    expect(couponToApply('  save10 ')).toBe('SAVE10');
  });
  it('is nothing when only spaces were typed', () => {
    expect(couponToApply('')).toBeNull();
    expect(couponToApply('    ')).toBeNull();
  });
});

describe('invalidCouponMessage', () => {
  it('gives the server words when the coupon is bad', () => {
    expect(invalidCouponMessage(new ApiError(400, 'Coupon is used up', null, { code: 'INVALID_COUPON' }))).toBe(
      'Coupon is used up',
    );
  });

  it('has its own words when the server gave none', () => {
    expect(invalidCouponMessage(new ApiError(400, '', null, { code: 'INVALID_COUPON' }))).toBe(
      'This coupon code is invalid or has expired.',
    );
  });

  it('is nothing for any other failure, so it is not mistaken for a bad coupon', () => {
    expect(invalidCouponMessage(new ApiError(500, 'down', null, { code: 'INTERNAL_ERROR' }))).toBeNull();
    expect(invalidCouponMessage(new ApiError(0, 'offline', undefined, { isNetwork: true }))).toBeNull();
    expect(invalidCouponMessage(new Error('boom'))).toBeNull();
    expect(invalidCouponMessage(null)).toBeNull();
  });
});

describe('couponState', () => {
  it('is none when no coupon was asked for', () => {
    expect(couponState({ appliedCode: null, estimate: estimate(null), isFetching: false })).toBe('none');
  });

  it('is checking while the server is being asked', () => {
    expect(couponState({ appliedCode: 'SAVE5', estimate: estimate('SAVE5'), isFetching: true })).toBe('checking');
    expect(couponState({ appliedCode: 'SAVE5', estimate: undefined, isFetching: true })).toBe('checking');
  });

  it('is applied only when the answer names this exact coupon', () => {
    expect(couponState({ appliedCode: 'SAVE5', estimate: estimate('SAVE5'), isFetching: false })).toBe('applied');
  });

  it('is unconfirmed when the answer used no coupon, or a different one, or there is no answer', () => {
    expect(couponState({ appliedCode: 'SAVE5', estimate: estimate(null), isFetching: false })).toBe('unconfirmed');
    expect(couponState({ appliedCode: 'SAVE5', estimate: estimate('OTHER'), isFetching: false })).toBe('unconfirmed');
    expect(couponState({ appliedCode: 'SAVE5', estimate: undefined, isFetching: false })).toBe('unconfirmed');
  });
});

describe('couponForBooking', () => {
  it('sends the coupon only when the server confirmed it', () => {
    expect(couponForBooking('applied', 'SAVE5')).toBe('SAVE5');
    expect(couponForBooking('checking', 'SAVE5')).toBeNull();
    expect(couponForBooking('unconfirmed', 'SAVE5')).toBeNull();
    expect(couponForBooking('none', null)).toBeNull();
  });
});
