'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { requireToken } from '@/lib/require-token';
import { useAuth } from '@/lib/useAuth';
import { fetchBookingDetail } from './fetch-booking-detail';
import { bookingDetailKey } from './query-keys';

/** One booking and its events. Pass '' while the id is not known: nothing is asked then. */
export function useBookingDetail(bookingId: string) {
  const { token, ready } = useAuth();
  return useQuery({
    queryKey: bookingDetailKey(bookingId),
    queryFn: () => fetchBookingDetail(api, requireToken(token), bookingId),
    enabled: ready && token !== null && bookingId !== '',
    staleTime: 0,
  });
}
