import type { Api } from '@/lib/create-api';
import type { ApiEnvelope } from '../types';
import { parseDuesHistory } from './parse-dues-history';
import type { DuesHistory } from './types';

/** Asks the server for every outstanding charge and the history. Throws if the answer cannot be read. */
export async function fetchDuesHistory(api: Pick<Api, 'get'>, token: string): Promise<DuesHistory> {
  const response = await api.get<ApiEnvelope<unknown>>('/api/v1/wallet/dues/history', token);
  return parseDuesHistory(response?.data);
}
