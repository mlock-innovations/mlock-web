import type { BookingDetail } from './booking-detail-types';
import type { LockerSpecs } from './parse-locker-specs';
import type { BookingEvent } from './types';

/** Whether money really changed hands. The status alone does not say: a paid booking can also end up cancelled. */
export function wasPaid(events: readonly BookingEvent[]): boolean {
  return events.some((event) => event.eventType === 'payment_succeeded');
}

/** How long the locker was really used, in whole minutes; unknown when a time is missing or the end is before the start. */
export function actualDurationMinutes(booking: Pick<BookingDetail, 'actualStart' | 'actualEnd'>): number | null {
  if (booking.actualStart === null || booking.actualEnd === null) return null;
  const start = Date.parse(booking.actualStart);
  const end = Date.parse(booking.actualEnd);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return null;
  return Math.round((end - start) / 60_000);
}

export function durationParts(totalMinutes: number): { readonly hours: number; readonly minutes: number } {
  return { hours: Math.floor(totalMinutes / 60), minutes: totalMinutes % 60 };
}

/** The short reference shown for a booking: the first eight characters of its id, in capitals. */
export function shortBookingId(id: string): string {
  return id.toUpperCase().slice(0, 8);
}

const NEVER_STARTED: readonly string[] = ['cancelled', 'expired', 'pending'];

/** "Phone stored" is shown for a stored phone, except on a booking that never went ahead. */
export function showsPhoneStored(booking: Pick<BookingDetail, 'phoneStored' | 'status'>): boolean {
  return booking.phoneStored && !NEVER_STARTED.includes(booking.status);
}

export type StatusIcon = 'check-circle' | 'x-circle' | 'clock' | 'radio' | 'warning' | 'dot';

export interface StatusLook {
  /** The text key for the status, or null for a status we do not know (then the server's own word is shown). */
  readonly labelKey: string | null;
  readonly color: string;
  readonly bg: string;
  readonly icon: StatusIcon;
}

/** The colours, icon and words for a booking status, as on the phone. */
export function statusLook(status: string): StatusLook {
  switch (status) {
    case 'completed':
      return { labelKey: 'bookings.status.completed', color: '#16a34a', bg: '#f0fdf4', icon: 'check-circle' };
    case 'cancelled':
      return { labelKey: 'bookings.status.cancelled', color: '#dc2626', bg: '#fef2f2', icon: 'x-circle' };
    case 'confirmed':
      return { labelKey: 'bookings.status.confirmed', color: '#2563eb', bg: '#eff6ff', icon: 'clock' };
    case 'active':
      return { labelKey: 'bookings.status.active', color: '#16a34a', bg: '#f0fdf4', icon: 'radio' };
    case 'expired':
      return { labelKey: 'bookings.status.expired', color: '#d97706', bg: '#fffbeb', icon: 'warning' };
    default:
      return { labelKey: null, color: '#64748b', bg: '#f8fafc', icon: 'dot' };
  }
}

/** The locker's place in the station, only when both the row and the column are known. */
export function lockerPosition(specs: Pick<LockerSpecs, 'rowPosition' | 'columnPosition'>): { readonly row: number; readonly column: number } | null {
  if (specs.rowPosition === null || specs.columnPosition === null) return null;
  return { row: specs.rowPosition, column: specs.columnPosition };
}

/** "30×40×50 cm", only when all three sides are known. */
export function dimensionsText(specs: Pick<LockerSpecs, 'heightCm' | 'widthCm' | 'depthCm'>): string | null {
  if (specs.heightCm === null || specs.widthCm === null || specs.depthCm === null) return null;
  return `${specs.heightCm}×${specs.widthCm}×${specs.depthCm} cm`;
}
