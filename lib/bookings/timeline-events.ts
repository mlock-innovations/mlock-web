import { isPaise } from '@/lib/money-flow/read-helpers';
import type { BookingEvent } from './types';

export type EventTone = 'blue' | 'green' | 'red' | 'amber' | 'violet' | 'cyan' | 'slate';
export type EventIcon = 'check-circle' | 'log-in' | 'log-out' | 'x-circle' | 'timer' | 'card' | 'clock' | 'lock-open' | 'lock-closed' | 'dot';

export type EventPresentation =
  | {
      readonly known: true;
      readonly labelKey: string;
      readonly descriptionKey: string;
      readonly tone: EventTone;
      readonly icon: EventIcon;
    }
  | { readonly known: false; readonly rawLabel: string; readonly tone: 'slate'; readonly icon: 'dot' };

const KNOWN: Readonly<Record<string, { readonly tone: EventTone; readonly icon: EventIcon }>> = {
  booking_confirmed: { tone: 'blue', icon: 'check-circle' },
  booking_checked_in: { tone: 'green', icon: 'log-in' },
  booking_checked_out: { tone: 'green', icon: 'log-out' },
  booking_cancelled: { tone: 'red', icon: 'x-circle' },
  booking_expired: { tone: 'amber', icon: 'timer' },
  payment_succeeded: { tone: 'green', icon: 'card' },
  payment_failed: { tone: 'red', icon: 'card' },
  overtime_payment_succeeded: { tone: 'amber', icon: 'clock' },
  door_opened: { tone: 'violet', icon: 'lock-open' },
  door_closed: { tone: 'cyan', icon: 'lock-closed' },
  locker_held: { tone: 'slate', icon: 'lock-closed' },
};

/**
 * How one timeline event looks: its colour, its icon, and the text keys for its title and its one-line
 * description. An event type we have no words for is shown by its own name (underscores as spaces) in plain grey.
 */
export function eventPresentation(eventType: string): EventPresentation {
  const found = Object.prototype.hasOwnProperty.call(KNOWN, eventType) ? KNOWN[eventType] : undefined;
  if (found === undefined) return { known: false, rawLabel: eventType.replace(/_/g, ' '), tone: 'slate', icon: 'dot' };
  return {
    known: true,
    labelKey: `bookings.timeline.${eventType}.label`,
    descriptionKey: `bookings.timeline.${eventType}.description`,
    tone: found.tone,
    icon: found.icon,
  };
}

/** One piece of the detail line under an event. The screen puts words around each and joins them with a dot. */
export type DetailPart =
  | { readonly kind: 'amount'; readonly paise: number }
  | { readonly kind: 'paid-of'; readonly paidPaise: number; readonly totalPaise: number }
  | { readonly kind: 'via'; readonly method: 'wallet' | 'razorpay' }
  | { readonly kind: 'reference'; readonly id: string }
  | { readonly kind: 'invoice'; readonly number: string }
  | { readonly kind: 'reason'; readonly text: string };

function nonEmptyText(value: unknown): string | null {
  return typeof value === 'string' && value !== '' ? value : null;
}

/** Real text with the spaces around it removed, or null when there is none. Used for the written reason of a cancellation. */
function usableText(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  return text === '' ? null : text;
}

function paymentParts(meta: Record<string, unknown>): DetailPart[] {
  const parts: DetailPart[] = [];
  const amount = meta['amount_paise'];
  const shortfall = meta['shortfall_paise'];
  if (isPaise(amount) && amount > 0) {
    // The wallet covered only part: say how much was paid of the total. A shortfall larger than the amount cannot
    // be true, so it is ignored instead of showing a negative payment.
    if (isPaise(shortfall) && shortfall > 0 && shortfall <= amount) {
      parts.push({ kind: 'paid-of', paidPaise: amount - shortfall, totalPaise: amount });
    } else {
      parts.push({ kind: 'amount', paise: amount });
    }
  }
  const method = nonEmptyText(meta['payment_method']);
  if (method !== null) parts.push({ kind: 'via', method: method === 'wallet' ? 'wallet' : 'razorpay' });
  const reference = nonEmptyText(meta['razorpay_payment_id']);
  if (reference !== null) parts.push({ kind: 'reference', id: reference });
  return parts;
}

/** The detail line of an event as pieces: payment amounts and references, the invoice, the cancel reason. */
export function eventDetail(event: BookingEvent): DetailPart[] {
  const meta = event.metadata;
  if (meta === null) return [];
  switch (event.eventType) {
    case 'payment_succeeded':
    case 'overtime_payment_succeeded':
      return paymentParts(meta);
    case 'booking_confirmed': {
      const number = nonEmptyText(meta['invoice_number']);
      return number === null ? [] : [{ kind: 'invoice', number }];
    }
    case 'booking_cancelled': {
      const reason = usableText(meta['detail']) ?? usableText(meta['reason']);
      return reason === null ? [] : [{ kind: 'reason', text: reason.replace(/_/g, ' ') }];
    }
    default:
      return [];
  }
}
