'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { requireToken } from '@/lib/require-token';
import { useAuth } from '@/lib/useAuth';
import { confirmedPollMs } from './confirmed-state';
import { fetchBookingDetail } from './fetch-booking-detail';
import { bookingDetailKey } from './query-keys';

/**
 * The booking behind the "Booking Confirmed" page, asked again every few seconds until it is active. A wallet booking
 * is already active; a card booking stays pending until the payment provider confirms. Pass '' while the id is unknown.
 */
export function useConfirmedBooking(bookingId: string) {
  const { token, ready } = useAuth();
  return useQuery({
    queryKey: bookingDetailKey(bookingId),
    queryFn: () => fetchBookingDetail(api, requireToken(token), bookingId),
    enabled: ready && token !== null && bookingId !== '',
    staleTime: 0,
    // Failed answers count too, so a server that keeps failing cannot keep the page asking forever.
    refetchInterval: (query) => confirmedPollMs(query.state.data?.booking.status ?? null, query.state.dataUpdateCount + query.state.errorUpdateCount),
  });
}

/** False at first, true once this many milliseconds have passed since the page opened. */
export function useElapsed(milliseconds: number): boolean {
  const [elapsed, setElapsed] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setElapsed(true), milliseconds);
    return () => clearTimeout(timer);
  }, [milliseconds]);
  return elapsed;
}
