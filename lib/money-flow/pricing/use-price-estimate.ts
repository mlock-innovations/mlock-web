'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { requireToken } from '@/lib/require-token';
import { useAuth } from '@/lib/useAuth';
import { fetchEstimateWithCouponFallback } from './fetch-estimate-with-fallback';
import { PRICING_QUERY_KEYS } from './query-keys';
import type { EstimateKeyParts } from './query-keys';

/**
 * The price for this locker, length and coupon, always asked of the server (never reused). A price that carries
 * a coupon is not even kept in the cache afterwards, because a coupon can be used up or expire at any moment.
 * A new length or coupon is a new question, so the old price is never shown for it.
 */
export function usePriceEstimate(parts: EstimateKeyParts) {
  const { token, ready } = useAuth();
  const { stationId, lockerSize, durationMinutes, couponCode } = parts;
  return useQuery({
    queryKey: PRICING_QUERY_KEYS.estimate(parts),
    queryFn: () => {
      if (durationMinutes === null) throw new Error('No length chosen');
      return fetchEstimateWithCouponFallback(api, requireToken(token), {
        lockerSize,
        stationId,
        durationMinutes,
        couponCode,
      });
    },
    enabled: ready && token !== null && durationMinutes !== null,
    staleTime: 0,
    retry: false,
    gcTime: couponCode !== null ? 0 : undefined,
  });
}
