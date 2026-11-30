'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { requireToken } from '@/lib/require-token';
import { useAuth } from '@/lib/useAuth';
import { fetchStationAvailability } from './fetch-availability';
import { STATION_QUERY_KEYS } from './query-keys';

/** How many lockers are free, refreshed every 30 seconds while the page is open, as in the phone app. */
export function useStationAvailability(stationId: string) {
  const { token, ready } = useAuth();
  return useQuery({
    queryKey: STATION_QUERY_KEYS.availability(stationId),
    queryFn: () => fetchStationAvailability(api, requireToken(token), stationId),
    enabled: ready && token !== null && stationId !== '',
    staleTime: 0,
    refetchInterval: 30_000,
  });
}
