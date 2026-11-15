'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { requireToken } from '@/lib/require-token';
import { useAuth } from '@/lib/useAuth';
import { fetchStationDetail } from './fetch-station-detail';
import { STATION_QUERY_KEYS } from './query-keys';

/**
 * The station, always asked fresh when a page opens. Its status and opening hours decide whether booking is
 * allowed at all, so an old copy from an earlier visit must never be trusted.
 */
export function useStationDetail(stationId: string) {
  const { token, ready } = useAuth();
  return useQuery({
    queryKey: STATION_QUERY_KEYS.detail(stationId),
    queryFn: () => fetchStationDetail(api, requireToken(token), stationId),
    enabled: ready && token !== null && stationId !== '',
    staleTime: 0,
  });
}
