'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { requireToken } from '@/lib/require-token';
import { useAuth } from '@/lib/useAuth';
import { fetchLockers } from './fetch-lockers';
import { STATION_QUERY_KEYS } from './query-keys';

/** The locker layout, asked fresh every time the picker opens and refreshed every 15 seconds while it is open. */
export function useLockers(stationId: string) {
  const { token, ready } = useAuth();
  return useQuery({
    queryKey: STATION_QUERY_KEYS.lockers(stationId),
    queryFn: () => fetchLockers(api, requireToken(token), stationId),
    enabled: ready && token !== null && stationId !== '',
    staleTime: 0,
    refetchOnMount: 'always',
    refetchInterval: 15_000,
  });
}
