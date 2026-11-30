'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { requireToken } from '@/lib/require-token';
import { useAuth } from '@/lib/useAuth';
import { fetchDuesHistory } from './fetch-dues-history';
import { DUES_HISTORY_QUERY_KEY } from './query-key';

/**
 * Every outstanding charge and the history of past ones, asked fresh every time the page opens, so a charge
 * that was just paid is never shown as still owed from an old copy.
 */
export function useDuesHistory() {
  const { token, ready } = useAuth();
  return useQuery({
    queryKey: DUES_HISTORY_QUERY_KEY,
    queryFn: () => fetchDuesHistory(api, requireToken(token)),
    enabled: ready && token !== null,
    staleTime: 0,
    refetchOnMount: 'always',
  });
}
