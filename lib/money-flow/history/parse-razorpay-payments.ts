import {
  invalidResponse,
  isRecord,
  readNullableText,
  readRequiredPaise,
  readRequiredText,
  readText,
} from '../read-helpers';
import type { RazorpayPayment } from './types';

export function parsePayment(raw: unknown): RazorpayPayment {
  if (!isRecord(raw)) throw invalidResponse();
  return {
    id: readRequiredText(raw['id']),
    bookingId: readText(raw['booking_id']),
    amountPaise: readRequiredPaise(raw['amount_paise']),
    status: readText(raw['status']),
    paymentMethod: readNullableText(raw['payment_method']),
    razorpayPaymentId: readNullableText(raw['razorpay_payment_id']),
    capturedAt: readNullableText(raw['captured_at']),
    createdAt: readRequiredText(raw['created_at']),
  };
}

/** Reads the list of card and UPI payments. A payment with a wrong amount or no date refuses the whole list. */
export function parseRazorpayPayments(data: unknown): readonly RazorpayPayment[] {
  const root = isRecord(data) ? data : null;
  const payments = root?.['payments'];
  if (!Array.isArray(payments)) throw invalidResponse();
  return payments.map(parsePayment);
}
