'use client';

import { useInfiniteQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { requireToken } from '@/lib/require-token';
import { useAuth } from '@/lib/useAuth';
import { fetchHistoryPage } from './fetch-booking-data';
import { nextHistoryOffset } from './history-rows';
import { BOOKING_HISTORY_KEY } from './query-keys';

/** The booking history, ten at a time. `fetchNextPage` loads the next ten while `hasNextPage` is true. */
export function useBookingHistory() {
  const { token, ready } = useAuth();
  return useInfiniteQuery({
    queryKey: BOOKING_HISTORY_KEY,
    queryFn: ({ pageParam }) => fetchHistoryPage(api, requireToken(token), pageParam),
    initialPageParam: 0,
    getNextPageParam: nextHistoryOffset,
    enabled: ready && token !== null,
    staleTime: 0,
  });
}
