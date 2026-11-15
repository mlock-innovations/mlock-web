import type { Api } from '@/lib/create-api';
import { invalidCouponMessage } from './coupon';
import { fetchPriceEstimate } from './fetch-estimate';
import type { EstimateRequest, PriceEstimate } from './types';

export interface PricedEstimate {
  readonly estimate: PriceEstimate;
  /** Set when the server refused the coupon that was asked for: the code and the words to show. */
  readonly rejectedCoupon: { readonly code: string; readonly message: string } | null;
}

/**
 * The price, with a bad coupon handled the way the phone app handles it: when the server says the coupon is
 * invalid, the price is asked for again without it, so a bad coupon never blocks a booking, and the rejection
 * is reported along with the price. Every other failure is passed on unchanged, never hidden behind a price.
 */
export async function fetchEstimateWithCouponFallback(
  api: Pick<Api, 'get'>,
  token: string,
  request: EstimateRequest,
): Promise<PricedEstimate> {
  try {
    return { estimate: await fetchPriceEstimate(api, token, request), rejectedCoupon: null };
  } catch (error) {
    const message = request.couponCode === null ? null : invalidCouponMessage(error);
    if (request.couponCode === null || message === null) throw error;
    const estimate = await fetchPriceEstimate(api, token, { ...request, couponCode: null });
    return { estimate, rejectedCoupon: { code: request.couponCode, message } };
  }
}
