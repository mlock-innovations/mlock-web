import type { Api } from '@/lib/create-api';
import type { CheckoutPrefill, CheckoutRequest, CheckoutResult } from '@/lib/payments/checkout-types';
import { invalidResponse } from '../read-helpers';
import { describeRequestFailure } from '../request-failure';
import type { RequestFailure } from '../request-failure';
import type { ApiEnvelope } from '../types';
import { parseTopupOrder } from './parse-topup-order';
import type { TopupOrder } from './types';

export interface TopupContext {
  readonly api: Pick<Api, 'post'>;
  readonly token: string;
  /** Opens the payment window; already bound to the shop key. */
  readonly checkout: (request: CheckoutRequest) => Promise<CheckoutResult>;
}

export interface TopupInput {
  readonly amountPaise: number;
  readonly prefill?: CheckoutPrefill;
}

/**
 * How the payment step ended. "paid" only means Razorpay took the payment: the wallet is credited a few
 * seconds later by the server, so the screen then calls waitForTopupCredit.
 */
export type TopupOutcome =
  | { readonly kind: 'paid'; readonly amountPaise: number }
  | { readonly kind: 'cancelled' }
  | { readonly kind: 'payment-failed'; readonly description: string | null }
  | { readonly kind: 'order-failed'; readonly failure: RequestFailure };

/**
 * One top-up from the tap on Add to the end of the payment window, following the phone app:
 * ask the server for an order, open Razorpay for exactly that order, report how it ended.
 * The amount was already checked with checkTopupAmount before this is called.
 */
export async function runTopup(context: TopupContext, input: TopupInput): Promise<TopupOutcome> {
  const { api, token, checkout } = context;

  let order: TopupOrder;
  try {
    const response = await api.post<ApiEnvelope<unknown>>(
      '/api/v1/wallet/topup/initiate',
      { amount_paise: input.amountPaise },
      token,
    );
    order = parseTopupOrder(response?.data);
    // Never charge an amount the person did not ask for.
    if (order.amountPaise !== input.amountPaise) throw invalidResponse();
  } catch (error) {
    return { kind: 'order-failed', failure: describeRequestFailure(error) };
  }

  let result: CheckoutResult;
  try {
    result = await checkout({
      orderId: order.razorpayOrderId,
      amountPaise: order.amountPaise,
      description: 'MLock Wallet Top-up',
      prefill: input.prefill,
    });
  } catch {
    result = { status: 'failed', description: null };
  }

  if (result.status === 'paid') return { kind: 'paid', amountPaise: order.amountPaise };
  if (result.status === 'cancelled') return { kind: 'cancelled' };
  return { kind: 'payment-failed', description: result.description };
}
