import type { Api } from '@/lib/create-api';
import type { ApiEnvelope } from '../money-flow/types';
import { parseStationDetail } from './parse-station-detail';
import type { StationDetail } from './types';

/** Asks the server for one station. The id is encoded so it can never change the path. Throws if the answer cannot be read. */
export async function fetchStationDetail(api: Pick<Api, 'get'>, token: string, stationId: string): Promise<StationDetail> {
  const response = await api.get<ApiEnvelope<unknown>>(`/api/v1/stations/${encodeURIComponent(stationId)}`, token);
  return parseStationDetail(response?.data);
}
