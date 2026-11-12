import type { Api } from '@/lib/create-api';
import type { ApiEnvelope } from '../types';
import { parseTransactionsPage } from './parse-transactions-page';
import type { TransactionsPage } from './types';

export const TRANSACTIONS_PAGE_SIZE = 20;

/** Asks the server for one page of the wallet ledger, newest first. Pages start at 1. */
export async function fetchTransactionsPage(
  api: Pick<Api, 'get'>,
  token: string,
  page: number,
  limit: number = TRANSACTIONS_PAGE_SIZE,
): Promise<TransactionsPage> {
  if (!Number.isInteger(page) || page < 1) throw new RangeError('The page must be a whole number from 1.');
  if (!Number.isInteger(limit) || limit < 1) throw new RangeError('The page size must be a whole number from 1.');
  const response = await api.get<ApiEnvelope<unknown>>(
    `/api/v1/wallet/transactions?limit=${limit}&page=${page}`,
    token,
  );
  return parseTransactionsPage(response?.data);
}
