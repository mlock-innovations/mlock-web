import type { BookingFailure } from '@/lib/money-flow/booking-errors';

export interface BookingFailedNotice {
  readonly titleKey: 'payment.bookingNotMadeTitle' | 'payment.bookingNotConfirmedTitle';
  /** Our own wording. Null when the server's own words (messageText) are shown instead. */
  readonly messageKey: 'payment.bookingFailed' | 'payment.bookingUnconfirmedMsg' | 'payment.connectionDropped' | null;
  /** The server's own words, shown as the message when it gave any. */
  readonly messageText: string | null;
  /** "You have not been charged." Only given when the server clearly refused the booking. */
  readonly noteKey: 'payment.notChargedNote' | null;
}

/**
 * What the customer is told when the booking could not be made. No payment has been taken yet at this point, so the
 * title must never say "Payment failed".
 *
 * "You have not been charged" is said only when the server clearly refused (a real answer, with its own words).
 * When the connection dropped, the server failed, or the answer was unreadable, we cannot tell whether the booking
 * was made, so the notice says it could not be confirmed and makes no promise about charges.
 */
export function bookingFailedNotice(failure: BookingFailure): BookingFailedNotice {
  if (failure.kind === 'connection-dropped') {
    return { titleKey: 'payment.bookingNotConfirmedTitle', messageKey: 'payment.connectionDropped', messageText: null, noteKey: null };
  }
  if (failure.outcomeUnknown || failure.message === null) {
    return { titleKey: 'payment.bookingNotConfirmedTitle', messageKey: 'payment.bookingUnconfirmedMsg', messageText: null, noteKey: null };
  }
  const words = failure.message.trim();
  if (words === '') {
    return { titleKey: 'payment.bookingNotMadeTitle', messageKey: 'payment.bookingFailed', messageText: null, noteKey: 'payment.notChargedNote' };
  }
  return { titleKey: 'payment.bookingNotMadeTitle', messageKey: null, messageText: words, noteKey: 'payment.notChargedNote' };
}
