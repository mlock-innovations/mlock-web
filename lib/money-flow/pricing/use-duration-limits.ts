'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { requireToken } from '@/lib/require-token';
import { useAuth } from '@/lib/useAuth';
import { fetchDurationLimits } from './fetch-duration-limits';
import { PRICING_QUERY_KEYS } from './query-keys';

const LIMITS_FRESH_MS = 5 * 60 * 1000;

/**
 * How short and how long a booking can be for this locker size at this station. Without it the slider could
 * offer a length the server refuses, so the page waits for it. A failure is not retried by itself; the page
 * shows it with a Retry button.
 */
export function useDurationLimits(stationId: string, lockerSize: string) {
  const { token, ready } = useAuth();
  return useQuery({
    queryKey: PRICING_QUERY_KEYS.limits(stationId, lockerSize),
    queryFn: () => fetchDurationLimits(api, requireToken(token), { stationId, lockerSize }),
    enabled: ready && token !== null && stationId !== '' && lockerSize !== '',
    staleTime: LIMITS_FRESH_MS,
    retry: false,
  });
}
