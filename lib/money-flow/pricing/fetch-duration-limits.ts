import type { Api } from '@/lib/create-api';
import type { ApiEnvelope } from '../types';
import { parseDurationLimits } from './parse-duration-limits';
import type { DurationLimits } from './types';

/** Asks the server how short and how long a booking can be for this locker size at this station. */
export async function fetchDurationLimits(
  api: Pick<Api, 'get'>,
  token: string,
  request: { readonly lockerSize: string; readonly stationId: string },
): Promise<DurationLimits> {
  const params = new URLSearchParams({ lockerSize: request.lockerSize, stationId: request.stationId });
  const response = await api.get<ApiEnvelope<unknown>>(`/api/v1/bookings/duration-limits?${params.toString()}`, token);
  return parseDurationLimits(response?.data);
}
