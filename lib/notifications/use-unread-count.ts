'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { requireToken } from '@/lib/require-token';
import { useAuth } from '@/lib/useAuth';
import { fetchUnreadCount } from './api';
import { UNREAD_COUNT_QUERY_KEY } from './query-keys';

/** How often the Alerts badge asks again (same as the phone app). */
export const UNREAD_COUNT_REFRESH_MS = 60_000;

/** The number on the Alerts badge. */
export function useUnreadCount() {
  const { token, ready } = useAuth();
  return useQuery({
    queryKey: UNREAD_COUNT_QUERY_KEY,
    queryFn: () => fetchUnreadCount(api, requireToken(token)),
    enabled: ready && token !== null,
    refetchInterval: UNREAD_COUNT_REFRESH_MS,
  });
}
