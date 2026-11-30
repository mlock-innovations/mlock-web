import { bookingEndMs, bookingHero } from '@/lib/money-flow/overtime/booking-clock';
import type { Hero } from '@/lib/money-flow/overtime/booking-clock';
import type { ActiveBooking } from './types';

/**
 * The big number for a booking at the moment `nowMs` (the device clock). The server's clock is used, not the
 * device's: `serverOffsetMs` says how far apart they were when the booking was read.
 */
export function bookingHeroFor(booking: ActiveBooking, nowMs: number): Hero {
  const endMs = bookingEndMs(booking);
  return bookingHero({
    timeLeftMs: endMs === null ? null : endMs - (nowMs + booking.serverOffsetMs),
    checkoutRequestedAt: booking.checkoutRequestedAt,
    freeMinutes: booking.doorCloseFreeMinutes,
    serverOffset: booking.serverOffsetMs,
    nowMs,
    doorOpen: booking.doorStatus === 'open',
  });
}
