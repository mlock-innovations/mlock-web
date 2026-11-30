'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { requireToken } from '@/lib/require-token';
import { useAuth } from '@/lib/useAuth';
import { fetchBookingTimeline } from './fetch-booking-data';
import { bookingTimelineKey } from './query-keys';

/** The events of the current booking. Pass '' while there is no booking: nothing is asked then. */
export function useBookingTimeline(bookingId: string, pollMs: number) {
  const { token, ready } = useAuth();
  return useQuery({
    queryKey: bookingTimelineKey(bookingId),
    queryFn: () => fetchBookingTimeline(api, requireToken(token), bookingId),
    enabled: ready && token !== null && bookingId !== '',
    refetchInterval: pollMs,
    staleTime: 0,
  });
}
