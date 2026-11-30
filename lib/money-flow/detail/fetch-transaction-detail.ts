import { ApiError } from '@/lib/api-error';
import type { Api } from '@/lib/create-api';
import type { RazorpayPayment } from '../history/types';
import type { ApiEnvelope } from '../types';
import { parsePaymentDetail } from './parse-payment-detail';
import { parseWalletTransactionDetail } from './parse-transaction-detail';
import type { WalletTransactionDetail } from './types';

/**
 * Asks for one thing by its id. Only a 404 that carries this endpoint's own "does not exist" code means the
 * thing is not there. Every other failure, including a 404 from a route the server does not have yet, is thrown
 * on, so the page offers "try again" instead of wrongly telling a person their payment is gone.
 */
async function fetchOne<T>(
  api: Pick<Api, 'get'>,
  token: string,
  path: string,
  notFoundCode: string,
  parse: (data: unknown) => T,
): Promise<T | null> {
  let response: ApiEnvelope<unknown> | null;
  try {
    response = await api.get<ApiEnvelope<unknown>>(path, token);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404 && error.code === notFoundCode) return null;
    throw error;
  }
  return parse(response?.data);
}

/** One of the person's own wallet transactions, or null when it does not exist. */
export function fetchWalletTransactionDetail(
  api: Pick<Api, 'get'>,
  token: string,
  id: string,
): Promise<WalletTransactionDetail | null> {
  return fetchOne(
    api,
    token,
    `/api/v1/wallet/transactions/${encodeURIComponent(id)}`,
    'TRANSACTION_NOT_FOUND',
    parseWalletTransactionDetail,
  );
}

/** One of the person's own card or UPI booking payments, or null when it does not exist. */
export function fetchPaymentDetail(api: Pick<Api, 'get'>, token: string, id: string): Promise<RazorpayPayment | null> {
  return fetchOne(api, token, `/api/v1/payments/${encodeURIComponent(id)}`, 'PAYMENT_NOT_FOUND', parsePaymentDetail);
}
