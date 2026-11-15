import type { RealtimeConnection } from '@/lib/realtime/booking-socket';

/** While the live connection is up, polling is only a slow safety net. */
export const LIVE_POLL_MS = 60_000;
/** Without the live connection, or without a booking, the screen asks often so it never goes stale. */
export const FAST_POLL_MS = 5_000;

/**
 * How often the booking screen asks the server for the booking and its timeline. No booking means fast, because
 * asking is how a booking made on another device (or just paid for) is noticed.
 */
export function bookingPollMs(connection: RealtimeConnection, hasBooking: boolean): number {
  return connection === 'live' && hasBooking ? LIVE_POLL_MS : FAST_POLL_MS;
}
