'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { applyDoorChange } from '@/lib/bookings/apply-door-change';
import { ACTIVE_BOOKING_KEY, bookingTimelineKey } from '@/lib/bookings/query-keys';
import type { ActiveBooking } from '@/lib/bookings/types';
import { API_BASE_URL } from '@/lib/env';
import { openBrowserSocket } from './browser-socket';
import { createBookingSocket } from './booking-socket';
import type { RealtimeConnection } from './booking-socket';
import type { BookingRealtimeEvent } from './events';
import { buildSocketUrl } from './socket-url';

interface UseBookingRealtimeOptions {
  /** The booking being watched. The connection is open only while this and the token are set. */
  readonly bookingId: string | undefined;
  readonly token: string | null;
  /** Called after the cached booking has been updated, for reactions on the screen itself. */
  readonly onEvent?: (event: BookingRealtimeEvent) => void;
  /** Called whenever the state of the live connection changes, so the screen can poll slowly while it is live. */
  readonly onConnectionChange?: (state: RealtimeConnection) => void;
}

/**
 * Keeps the booking screen up to date over the live connection. Door changes are put straight into the cached
 * booking; any other change, and every reconnect, makes the booking and its timeline load again. The REST answer
 * stays the truth. A new token (a refreshed session) starts a fresh connection.
 *
 * `connection` is "live" while updates arrive instantly; the screen polls slowly then, and quickly otherwise.
 */
export function useBookingRealtime({ bookingId, token, onEvent, onConnectionChange }: UseBookingRealtimeOptions): { connection: RealtimeConnection } {
  const queryClient = useQueryClient();
  const [state, setState] = useState<RealtimeConnection>('connecting');
  const onEventRef = useRef(onEvent);
  const onConnectionChangeRef = useRef(onConnectionChange);
  useEffect(() => {
    onEventRef.current = onEvent;
    onConnectionChangeRef.current = onConnectionChange;
  });

  const active = bookingId !== undefined && token !== null;

  useEffect(() => {
    if (bookingId === undefined || token === null) return undefined;

    const refreshSnapshot = (): void => {
      void queryClient.invalidateQueries({ queryKey: ACTIVE_BOOKING_KEY });
      void queryClient.invalidateQueries({ queryKey: bookingTimelineKey(bookingId) });
    };

    const manager = createBookingSocket({
      url: buildSocketUrl(API_BASE_URL),
      bookingId,
      getToken: () => token,
      createSocket: openBrowserSocket,
      onConnection: (next) => {
        setState(next);
        onConnectionChangeRef.current?.(next);
      },
      onRefresh: refreshSnapshot,
      onDoorChanged: (change) => {
        queryClient.setQueryData<ActiveBooking | null | undefined>(ACTIVE_BOOKING_KEY, (cached) => applyDoorChange(cached, bookingId, change));
        void queryClient.invalidateQueries({ queryKey: bookingTimelineKey(bookingId) });
        onEventRef.current?.({ kind: 'door_changed', bookingId });
      },
      onBookingChanged: (reason) => {
        refreshSnapshot();
        onEventRef.current?.({ kind: 'booking_changed', bookingId, reason });
      },
    });
    manager.start();

    const wake = (): void => {
      if (document.visibilityState === 'visible') manager.wake();
    };
    document.addEventListener('visibilitychange', wake);
    window.addEventListener('online', wake);
    return () => {
      document.removeEventListener('visibilitychange', wake);
      window.removeEventListener('online', wake);
      manager.stop();
    };
  }, [bookingId, token, queryClient]);

  return { connection: active ? state : 'closed' };
}
