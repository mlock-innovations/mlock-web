import type { Api } from '@/lib/create-api';
import type { ApiEnvelope } from '../money-flow/types';
import { parseStationAvailability } from './parse-availability';
import type { StationAvailability } from './types';

/** Asks the server how many lockers are free at a station. Throws if the answer cannot be read. */
export async function fetchStationAvailability(
  api: Pick<Api, 'get'>,
  token: string,
  stationId: string,
): Promise<StationAvailability> {
  const params = new URLSearchParams({ stationId });
  const response = await api.get<ApiEnvelope<unknown>>(`/api/v1/lockers/availability?${params.toString()}`, token);
  return parseStationAvailability(response?.data);
}
