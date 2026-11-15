import { invalidResponse, isPaise, isRecord } from '../read-helpers';
import type { TopupOrder } from './types';

/** Reads the answer to "make me a top-up order". An order without an id or without an amount is refused. */
export function parseTopupOrder(data: unknown): TopupOrder {
  const root = isRecord(data) ? data : null;
  const orderId = root?.['razorpay_order_id'];
  const amount = root?.['amount_paise'];
  if (typeof orderId !== 'string' || orderId === '') throw invalidResponse();
  if (!isPaise(amount) || amount === 0) throw invalidResponse();
  return { razorpayOrderId: orderId, amountPaise: amount };
}
