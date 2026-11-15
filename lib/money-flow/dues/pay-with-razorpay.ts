import type { Api } from '@/lib/create-api';
import type { CheckoutPrefill, CheckoutRequest, CheckoutResult } from '@/lib/payments/checkout-types';
import { describeRequestFailure } from '../request-failure';
import type { RequestFailure } from '../request-failure';
import type { Sleep } from '../sleep';
import type { ApiEnvelope } from '../types';
import { parseDueOrder } from './parse-due-order';
import type { DueOrder, DuesHistory } from './types';
import { waitForDueClearance } from './wait-for-clearance';

export interface PayDueRazorpayContext {
  readonly api: Pick<Api, 'get' | 'post'>;
  readonly token: string;
  /** Opens the payment window; already bound to the shop key. */
  readonly checkout: (request: CheckoutRequest) => Promise<CheckoutResult>;
  /** Called once the payment is taken and we start waiting for the server to clear the charge. */
  readonly onConfirming?: () => void;
  /** Called with every fresh list while waiting. */
  readonly onHistory?: (history: DuesHistory) => void;
  /** True once the screen is gone. */
  readonly shouldStop?: () => boolean;
  /** Replaced by a fake in tests. */
  readonly sleep?: Sleep;
}

export interface PayDueRazorpayInput {
  readonly dueId: string;
  readonly prefill?: CheckoutPrefill;
}

export type PayDueRazorpayOutcome =
  | { readonly kind: 'cleared' }
  | { readonly kind: 'received-pending' }
  | { readonly kind: 'cancelled' }
  | { readonly kind: 'payment-failed'; readonly description: string | null }
  | { readonly kind: 'order-failed'; readonly failure: RequestFailure };

/**
 * Pays one outstanding charge by card or UPI, following the phone app: ask the server for an order for that
 * charge, open Razorpay, and if it was paid wait for the server to clear the charge (the signed Razorpay
 * webhook is the only thing that clears it). "received-pending" means the payment went through but the
 * charge has not cleared yet; the screen says it can take a minute.
 */
export async function payDueWithRazorpay(
  context: PayDueRazorpayContext,
  input: PayDueRazorpayInput,
): Promise<PayDueRazorpayOutcome> {
  const { api, token, checkout } = context;

  let order: DueOrder;
  try {
    const response = await api.post<ApiEnvelope<unknown>>(
      '/api/v1/wallet/dues/pay/initiate',
      { booking_due_id: input.dueId },
      token,
    );
    order = parseDueOrder(response?.data, input.dueId);
  } catch (error) {
    return { kind: 'order-failed', failure: describeRequestFailure(error) };
  }

  let result: CheckoutResult;
  try {
    result = await checkout({
      orderId: order.razorpayOrderId,
      amountPaise: order.amountPaise,
      description: 'MLock outstanding charge',
      prefill: input.prefill,
    });
  } catch {
    result = { status: 'failed', description: null };
  }

  if (result.status === 'cancelled') return { kind: 'cancelled' };
  if (result.status === 'failed') return { kind: 'payment-failed', description: result.description };

  context.onConfirming?.();
  const cleared = await waitForDueClearance(api, token, input.dueId, {
    sleep: context.sleep,
    shouldStop: context.shouldStop,
    onHistory: context.onHistory,
  });
  return cleared ? { kind: 'cleared' } : { kind: 'received-pending' };
}
