import { invalidResponse, isPaise, isRecord } from '../read-helpers';
import type { OvertimeOrder } from './types';

/**
 * Reads the answer to "make me an order to pay my overtime by card". It must be for this booking, and its amount
 * a whole number of paise above zero, so a mixed-up answer never sends a payment to the wrong booking.
 */
export function parseOvertimeOrder(data: unknown, expectedBookingId: string): OvertimeOrder {
  const root = isRecord(data) ? data : null;
  const orderId = root?.['razorpay_order_id'];
  const amount = root?.['overtime_amount_paise'];
  const bookingId = root?.['booking_id'];
  if (typeof orderId !== 'string' || orderId === '') throw invalidResponse();
  if (!isPaise(amount) || amount === 0) throw invalidResponse();
  if (bookingId !== expectedBookingId) throw invalidResponse();
  return { razorpayOrderId: orderId, amountPaise: amount };
}
