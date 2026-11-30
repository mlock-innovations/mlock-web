import { dayLabel } from '@/lib/dates/day-label';
import type { DayText } from '@/lib/dates/day-label';
import type { HistoryBooking, HistoryPage } from './history-types';

/** Statuses of a booking that has not been paid for (and so has no amount and no way of paying to show). */
const UNPAID_STATUSES: ReadonlySet<string> = new Set(['cancelled', 'expired', 'pending']);
/** Statuses of a booking that is still going on; the Profile list is only for bookings that are over. */
const IN_PROGRESS_STATUSES: ReadonlySet<string> = new Set(['active', 'pending']);
const KNOWN_STATUSES: ReadonlySet<string> = new Set(['completed', 'cancelled', 'confirmed', 'active', 'expired', 'pending']);

export type BookingListRow =
  | { readonly kind: 'header'; readonly key: string; readonly label: string }
  | { readonly kind: 'booking'; readonly key: string; readonly booking: HistoryBooking };

/** The offset of the next page to ask for, or undefined when there are no more. A full page means there may be more. */
export function nextHistoryOffset(lastPage: HistoryPage): number | undefined {
  return lastPage.fetchedCount === lastPage.limit ? lastPage.offset + lastPage.limit : undefined;
}

/**
 * Turns the loaded pages into the rows of the list: a heading (Today, Yesterday, ...) above each run of bookings
 * from the same day. A booking that shows up on two pages (a new booking pushed it down) is listed once.
 * `hideInProgress` leaves out bookings that are active or waiting for payment: the Profile list shows only
 * bookings that are over, while the Bookings tab (which shows its list only when nothing is active) keeps them.
 */
export function buildHistoryRows(
  pages: readonly HistoryPage[],
  options: { readonly hideInProgress: boolean; readonly dayText?: DayText },
  now: Date = new Date(),
): BookingListRow[] {
  const rows: BookingListRow[] = [];
  const seen = new Set<string>();
  let lastLabel = '';
  for (const page of pages) {
    for (const booking of page.bookings) {
      if (seen.has(booking.id)) continue;
      seen.add(booking.id);
      if (options.hideInProgress && IN_PROGRESS_STATUSES.has(booking.status)) continue;
      const label = dayLabel(booking.scheduledStart, now, options.dayText);
      if (label !== lastLabel) {
        rows.push({ kind: 'header', key: `h-${label}-${booking.id}`, label });
        lastLabel = label;
      }
      rows.push({ kind: 'booking', key: booking.id, booking });
    }
  }
  return rows;
}

export type HistoryTone = 'good' | 'bad' | 'info' | 'warn' | 'pending' | 'neutral';

export interface HistoryRowFacts {
  /** False for a booking that was never charged: no amount and no way of paying are shown for it. */
  readonly wasPaid: boolean;
  readonly method: 'wallet' | 'razorpay' | null;
  readonly showAmount: boolean;
  readonly showPhoneStored: boolean;
  readonly icon: 'check' | 'close' | 'clock';
  readonly tone: HistoryTone;
  /** The text key for the status, or null for a status we have no words for (the screen then shows it as it is). */
  readonly statusLabelKey: string | null;
}

function toneOf(status: string): HistoryTone {
  switch (status) {
    case 'completed':
    case 'active':
      return 'good';
    case 'cancelled':
      return 'bad';
    case 'confirmed':
      return 'info';
    case 'expired':
      return 'warn';
    case 'pending':
      return 'pending';
    default:
      return 'neutral';
  }
}

/** What a row shows, decided from the booking's status; the screen only draws it. */
export function historyRowFacts(booking: HistoryBooking): HistoryRowFacts {
  const wasPaid = !UNPAID_STATUSES.has(booking.status);
  return {
    wasPaid,
    method: wasPaid ? (booking.paymentGateway === 'wallet' ? 'wallet' : 'razorpay') : null,
    showAmount: wasPaid && booking.amountPaise !== null,
    showPhoneStored: wasPaid && booking.phoneStored,
    icon: booking.status === 'completed' ? 'check' : booking.status === 'cancelled' ? 'close' : 'clock',
    tone: toneOf(booking.status),
    statusLabelKey: KNOWN_STATUSES.has(booking.status) ? `bookings.status.${booking.status}` : null,
  };
}
