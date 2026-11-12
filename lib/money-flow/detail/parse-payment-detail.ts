import { invalidResponse, isRecord } from '../read-helpers';
import { parsePayment } from '../history/parse-razorpay-payments';
import type { RazorpayPayment } from '../history/types';

/** Reads the answer for one card or UPI booking payment, with the same rules as the payments list. */
export function parsePaymentDetail(data: unknown): RazorpayPayment {
  const root = isRecord(data) ? data : null;
  const raw = root?.['payment'];
  if (!isRecord(raw)) throw invalidResponse();
  return parsePayment(raw);
}
