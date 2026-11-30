import type { Api } from '@/lib/create-api';
import type { ApiEnvelope } from '../money-flow/types';
import { parseLockers } from './parse-lockers';
import type { Locker } from './types';

/** Asks the server for every locker at a station. Throws if the answer cannot be read. */
export async function fetchLockers(api: Pick<Api, 'get'>, token: string, stationId: string): Promise<Locker[]> {
  const params = new URLSearchParams({ stationId });
  const response = await api.get<ApiEnvelope<unknown>>(`/api/v1/lockers?${params.toString()}`, token);
  return parseLockers(response?.data);
}
