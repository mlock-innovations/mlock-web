import type { Api } from '@/lib/create-api';
import type { ApiEnvelope } from '../types';
import { parseWalletBalance } from './parse-balance';
import type { WalletBalance } from './types';

/** Asks the server for the wallet balance. Throws if the request fails or the answer cannot be read. */
export async function fetchWalletBalance(api: Pick<Api, 'get'>, token: string): Promise<WalletBalance> {
  const response = await api.get<ApiEnvelope<unknown>>('/api/v1/wallet/balance', token);
  return parseWalletBalance(response?.data);
}
