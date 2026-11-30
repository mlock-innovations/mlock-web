'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { requireToken } from '@/lib/require-token';
import { useAuth } from '@/lib/useAuth';
import { PIN_STATUS_QUERY_KEY } from './query-key';
import { fetchPinStatus } from './pin-status';

/**
 * Whether this person has a storage PIN. Always asked fresh: support can set a temporary PIN at any time, so an
 * old answer must never be trusted. Read it through `settledData`.
 */
export function usePinStatus() {
  const { token, ready } = useAuth();
  return useQuery({
    queryKey: PIN_STATUS_QUERY_KEY,
    queryFn: () => fetchPinStatus(api, requireToken(token)),
    enabled: ready && token !== null,
    staleTime: 0,
    refetchOnMount: 'always',
  });
}
