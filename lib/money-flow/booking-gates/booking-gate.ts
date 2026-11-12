import { isOpenNow } from './station-hours';

/** What we know about a yes/no fact the server decides: yes, no, or not known yet (still loading, or the check failed). */
export type Check = 'yes' | 'no' | 'unknown';

export interface StationForGate {
  /** 'active', 'maintenance' or 'inactive'. */
  readonly status: string;
  /** The server's opening hours, as sent. */
  readonly operatingHours: unknown;
}

export type BookingGate =
  | { readonly kind: 'ok' }
  | { readonly kind: 'maintenance' }
  | { readonly kind: 'inactive' }
  | { readonly kind: 'closed' }
  | { readonly kind: 'active-booking' }
  | { readonly kind: 'pending-due' }
  /** The active-booking or outstanding-charges check is not known yet. The screen waits, or offers to retry. */
  | { readonly kind: 'unverified' };

/**
 * Why a person cannot start a booking at this station right now, or "ok". The order is the phone app's:
 * maintenance, inactive, outside opening hours, a booking already in progress, then outstanding charges.
 *
 * The phone app treats a check that has not loaded as "no", so a quick tap passes and only the server stops
 * it later. Here an unknown check is "unverified", so the person is never let into the locker picker on a guess.
 * The server still enforces every one of these rules; this only tells the person early.
 */
export function bookingGate(input: {
  readonly station: StationForGate;
  readonly activeBooking: Check;
  readonly pendingDue: Check;
  readonly now?: Date;
}): BookingGate {
  const { station, activeBooking, pendingDue, now } = input;
  if (station.status === 'maintenance') return { kind: 'maintenance' };
  if (station.status === 'inactive') return { kind: 'inactive' };
  if (!isOpenNow(station.operatingHours, now)) return { kind: 'closed' };
  if (activeBooking === 'yes') return { kind: 'active-booking' };
  if (pendingDue === 'yes') return { kind: 'pending-due' };
  if (activeBooking === 'unknown' || pendingDue === 'unknown') return { kind: 'unverified' };
  return { kind: 'ok' };
}

/** Open for booking: the station is active AND inside its opening hours. Status wins over the hours table. */
export function isStationOpen(station: StationForGate, now: Date = new Date()): boolean {
  return station.status === 'active' && isOpenNow(station.operatingHours, now);
}

/**
 * Whether the "choose a locker" button works. It needs the availability to be known and above zero, and the
 * station to be open and active.
 */
export function canChooseLocker(input: {
  readonly station: StationForGate;
  /** Lockers free right now, or null while unknown. */
  readonly totalAvailable: number | null;
  readonly now?: Date;
}): boolean {
  const { station, totalAvailable, now } = input;
  return totalAvailable !== null && totalAvailable > 0 && isStationOpen(station, now);
}
