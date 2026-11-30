'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { requireToken } from '@/lib/require-token';
import { useAuth } from '@/lib/useAuth';
import type { RealtimeConnection } from '@/lib/realtime/booking-socket';
import { fetchActiveBooking } from './fetch-booking-data';
import { bookingPollMs } from './poll-interval';
import { ACTIVE_BOOKING_KEY } from './query-keys';

/**
 * The current booking, the truth about whether the locker is still the person's. Always treated as old, so it is
 * asked again whenever the page returns to the foreground, and on a timer meanwhile (slowly while the live connection is up, quickly otherwise or when there is no booking). A failed ask keeps the
 * last good answer; it never turns into "no booking".
 */
export function useActiveBooking(connection: RealtimeConnection) {
  const { token, ready } = useAuth();
  return useQuery({
    queryKey: ACTIVE_BOOKING_KEY,
    queryFn: () => fetchActiveBooking(api, requireToken(token)),
    enabled: ready && token !== null,
    refetchInterval: (query) => bookingPollMs(connection, query.state.data !== null && query.state.data !== undefined),
    refetchOnWindowFocus: 'always',
    staleTime: 0,
  });
}
