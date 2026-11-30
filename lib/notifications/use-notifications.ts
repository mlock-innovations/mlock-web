'use client';

import { useInfiniteQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { requireToken } from '@/lib/require-token';
import { useAuth } from '@/lib/useAuth';
import { fetchNotificationsPage } from './api';
import { NOTIFICATIONS_QUERY_KEY } from './query-keys';

/**
 * The inbox, newest first, loaded one page at a time. It is asked fresh every time the page opens, so a person
 * never opens Alerts and sees yesterday's list.
 */
export function useNotifications() {
  const { token, ready } = useAuth();
  return useInfiniteQuery({
    queryKey: NOTIFICATIONS_QUERY_KEY,
    initialPageParam: 0,
    queryFn: ({ pageParam }) => fetchNotificationsPage(api, requireToken(token), pageParam),
    getNextPageParam: (lastPage) => lastPage.nextOffset ?? undefined,
    enabled: ready && token !== null,
    staleTime: 0,
    refetchOnMount: 'always',
  });
}
