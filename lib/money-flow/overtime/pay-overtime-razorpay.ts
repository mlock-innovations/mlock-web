import type { Api } from '@/lib/create-api';
import type { CheckoutPrefill, CheckoutRequest, CheckoutResult } from '@/lib/payments/checkout-types';
import { describeRequestFailure } from '../request-failure';
import type { RequestFailure } from '../request-failure';
import type { Sleep } from '../sleep';
import type { ApiEnvelope } from '../types';
import { parseOvertimeOrder } from './parse-overtime-order';
import { readAmountChanged } from './read-amount-changed';
import type { OvertimeOrder } from './types';
import { waitForCheckoutStarted } from './wait-for-checkout';

export interface PayOvertimeRazorpayContext {
  readonly api: Pick<Api, 'get' | 'post'>;
  readonly token: string;
  /** Opens the payment window; already bound to the shop key. */
  readonly checkout: (request: CheckoutRequest) => Promise<CheckoutResult>;
  /** Called once the payment is taken and we start waiting for the server to finish the checkout. */
  readonly onConfirming?: () => void;
  /** True once the screen is gone. */
  readonly shouldStop?: () => boolean;
  /** Replaced by a fake in tests. */
  readonly sleep?: Sleep;
}

export interface PayOvertimeRazorpayInput {
  readonly bookingId: string;
  /** The amount the person was shown. The payment window opens only for exactly this amount. */
  readonly shownAmountPaise: number;
  readonly prefill?: CheckoutPrefill;
}

export type PayOvertimeRazorpayOutcome =
  | { readonly kind: 'checkout-started' }
  | { readonly kind: 'received-pending' }
  | { readonly kind: 'cancelled' }
  | { readonly kind: 'payment-failed'; readonly description: string | null }
  | { readonly kind: 'amount-changed'; readonly newAmountPaise: number }
  | { readonly kind: 'order-failed'; readonly failure: RequestFailure };

/**
 * Pays the overtime by card or UPI, following the phone app: ask the server for an order, open Razorpay, and if
 * it was paid wait for the server to finish the checkout (only the signed webhook does that).
 *
 * One deliberate difference from the phone app: overtime grows with time, so the order can be for more than the
 * amount on screen. The phone app then charges the new amount without saying so. Here the payment window does not
 * open; the outcome is "amount-changed" with the new amount, and the screen shows it and asks again. The request names
 * the amount that was shown, so the server refuses (and creates no order) when it differs; the check after the order
 * is kept as a second guard.
 *
 * "received-pending" means the payment went through but the checkout has not started yet; the screen says it can
 * take a minute and to check the booking.
 */
export async function payOvertimeWithRazorpay(
  context: PayOvertimeRazorpayContext,
  input: PayOvertimeRazorpayInput,
): Promise<PayOvertimeRazorpayOutcome> {
  const { api, token, checkout } = context;

  let order: OvertimeOrder;
  try {
    const response = await api.post<ApiEnvelope<unknown>>(
      `/api/v1/bookings/${encodeURIComponent(input.bookingId)}/overtime-payment`,
      { paymentMethod: 'razorpay', expectedAmountPaise: input.shownAmountPaise },
      token,
    );
    order = parseOvertimeOrder(response?.data, input.bookingId);
  } catch (error) {
    const changed = readAmountChanged(error);
    if (changed !== null) return { kind: 'amount-changed', newAmountPaise: changed.newAmountPaise };
    return { kind: 'order-failed', failure: describeRequestFailure(error) };
  }

  if (order.amountPaise !== input.shownAmountPaise) {
    return { kind: 'amount-changed', newAmountPaise: order.amountPaise };
  }

  let result: CheckoutResult;
  try {
    result = await checkout({
      orderId: order.razorpayOrderId,
      amountPaise: order.amountPaise,
      description: 'MLock Overtime Payment',
      prefill: input.prefill,
    });
  } catch {
    result = { status: 'failed', description: null };
  }

  if (result.status === 'cancelled') return { kind: 'cancelled' };
  if (result.status === 'failed') return { kind: 'payment-failed', description: result.description };

  context.onConfirming?.();
  const started = await waitForCheckoutStarted(api, token, input.bookingId, {
    sleep: context.sleep,
    shouldStop: context.shouldStop,
  });
  return started ? { kind: 'checkout-started' } : { kind: 'received-pending' };
}
