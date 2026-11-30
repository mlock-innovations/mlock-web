import { invalidResponse, isPaise, isRecord } from '../read-helpers';
import type { DueOrder } from './types';

/**
 * Reads the answer to "make me an order to pay this charge". The order must be for the charge that was
 * asked about, so a mixed-up answer can never send a payment to the wrong charge.
 */
export function parseDueOrder(data: unknown, expectedDueId: string): DueOrder {
  const root = isRecord(data) ? data : null;
  const orderId = root?.['razorpay_order_id'];
  const amount = root?.['amount_paise'];
  const dueId = root?.['booking_due_id'];
  if (typeof orderId !== 'string' || orderId === '') throw invalidResponse();
  if (!isPaise(amount) || amount === 0) throw invalidResponse();
  if (dueId !== expectedDueId) throw invalidResponse();
  return { razorpayOrderId: orderId, amountPaise: amount, dueId };
}
