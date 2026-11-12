import type { Api } from '@/lib/create-api';
import type { ApiEnvelope } from '../types';
import { parsePriceEstimate } from './parse-estimate';
import type { EstimateRequest, PriceEstimate } from './types';

/**
 * Asks the server for the price. The coupon is sent only when there is one. The server checks the coupon
 * every time, so an estimate is never reused for a different coupon or a different length of time.
 */
export async function fetchPriceEstimate(
  api: Pick<Api, 'get'>,
  token: string,
  request: EstimateRequest,
): Promise<PriceEstimate> {
  const params = new URLSearchParams({
    lockerSize: request.lockerSize,
    stationId: request.stationId,
    durationMinutes: String(request.durationMinutes),
  });
  if (request.couponCode) params.set('couponCode', request.couponCode);
  const response = await api.get<ApiEnvelope<unknown>>(`/api/v1/bookings/estimate?${params.toString()}`, token);
  return parsePriceEstimate(response?.data);
}
