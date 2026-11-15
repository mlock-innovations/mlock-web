import type { Api } from '@/lib/create-api';
import { fetchDuesHistory } from '../dues/fetch-dues-history';
import { fetchPaymentDetail, fetchWalletTransactionDetail } from './fetch-transaction-detail';
import { findChargePayment } from './find-charge-payment';
import type { DetailSource, TransactionDetail } from './types';

async function loadFromWallet(api: Pick<Api, 'get'>, token: string, id: string): Promise<TransactionDetail | null> {
  const data = await fetchWalletTransactionDetail(api, token, id);
  return data === null ? null : { source: 'wallet', data };
}

async function loadFromPayments(api: Pick<Api, 'get'>, token: string, id: string): Promise<TransactionDetail | null> {
  const data = await fetchPaymentDetail(api, token, id);
  return data === null ? null : { source: 'razorpay', data };
}

async function loadFromCharges(api: Pick<Api, 'get'>, token: string, id: string): Promise<TransactionDetail | null> {
  const data = findChargePayment(await fetchDuesHistory(api, token), id);
  return data === null ? null : { source: 'charge', data };
}

/**
 * Loads one transaction for the detail page. Returns null only when the server clearly says it does not exist.
 * Any other failure (no connection, server error) is thrown, so the page can offer "try again" instead of
 * wrongly saying "not found". With no source in the link, the wallet is asked first and payments second.
 */
export async function loadTransactionDetail(
  api: Pick<Api, 'get'>,
  token: string,
  id: string,
  source: DetailSource | null,
): Promise<TransactionDetail | null> {
  if (source === 'wallet') return loadFromWallet(api, token, id);
  if (source === 'razorpay') return loadFromPayments(api, token, id);
  if (source === 'charge') return loadFromCharges(api, token, id);
  return (await loadFromWallet(api, token, id)) ?? loadFromPayments(api, token, id);
}
