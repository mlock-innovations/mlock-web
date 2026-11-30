import { ApiError } from '@/lib/api-error';
import type { PriceEstimate } from './types';

export const COUPON_MAX_LENGTH = 50;
const INVALID_COUPON_FALLBACK = 'This coupon code is invalid or has expired.';

/** What the coupon box holds as the person types: capital letters, at most 50 characters. */
export function normalizeCouponInput(text: string): string {
  return text.toUpperCase().slice(0, COUPON_MAX_LENGTH);
}

/** The code to ask the server about when Apply is pressed; null when there is nothing but spaces. */
export function couponToApply(text: string): string | null {
  const code = text.trim().toUpperCase().slice(0, COUPON_MAX_LENGTH);
  return code === '' ? null : code;
}

/**
 * If a failed price request failed BECAUSE the coupon is bad, the words to show; otherwise null. The screen
 * then drops the coupon and asks for the plain price again, so a bad coupon never blocks a booking.
 */
export function invalidCouponMessage(error: unknown): string | null {
  if (!(error instanceof ApiError) || error.code !== 'INVALID_COUPON') return null;
  return error.message !== '' ? error.message : INVALID_COUPON_FALLBACK;
}

export type CouponState = 'none' | 'checking' | 'applied' | 'unconfirmed';

/**
 * Where a coupon stands. It is only "applied" once the server has answered for this exact code and says it
 * used it. Until then the screen must not claim a discount.
 * - none: no coupon asked for.
 * - checking: asking the server now.
 * - applied: the server's answer names this coupon.
 * - unconfirmed: the server answered but did not use this coupon (or the request failed).
 */
export function couponState(input: {
  readonly appliedCode: string | null;
  readonly estimate: PriceEstimate | undefined;
  readonly isFetching: boolean;
}): CouponState {
  const { appliedCode, estimate, isFetching } = input;
  if (appliedCode === null) return 'none';
  if (isFetching) return 'checking';
  if (estimate !== undefined && estimate.couponCode === appliedCode) return 'applied';
  return 'unconfirmed';
}

/** The coupon to send with the booking: only one the server has confirmed, so the price shown is the price paid. */
export function couponForBooking(state: CouponState, appliedCode: string | null): string | null {
  return state === 'applied' ? appliedCode : null;
}
