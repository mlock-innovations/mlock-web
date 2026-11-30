import type { Api } from '@/lib/create-api';
import type { ApiEnvelope } from '../types';
import { parseRazorpayPayments } from './parse-razorpay-payments';
import type { RazorpayPayment } from './types';

/** Asks the server for the bookings paid by card or UPI. */
export async function fetchRazorpayPayments(api: Pick<Api, 'get'>, token: string): Promise<readonly RazorpayPayment[]> {
  const response = await api.get<ApiEnvelope<unknown>>('/api/v1/payments/history', token);
  return parseRazorpayPayments(response?.data);
}
