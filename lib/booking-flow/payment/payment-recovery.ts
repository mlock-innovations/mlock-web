/**
 * Rules for a booking that is held after its payment window closed without a payment.
 * No network and no screen code lives here, so the rules can be tested on their own.
 */

/**
 * What the server's booking status means for a customer who tried to pay:
 * - paid: the money was taken (confirmed is the short moment before the locker is activated)
 * - waiting: still unpaid, so the customer can try again
 * - ended: cancelled or expired, so the customer must start a new booking
 * - unknown: a missing or unrecognised status. Never guessed.
 */
export type HeldBookingState = 'paid' | 'waiting' | 'ended' | 'unknown';

export function classifyBookingStatus(status: unknown): HeldBookingState {
  if (status === 'confirmed' || status === 'active' || status === 'completed') return 'paid';
  if (status === 'pending') return 'waiting';
  if (status === 'cancelled' || status === 'expired') return 'ended';
  return 'unknown';
}

/**
 * What to do when the customer's own "Cancel booking" request fails.
 * A 409 means the booking changed on the server (for example it was paid at the last moment), so look at it
 * again. Anything else is shown to the customer as a failure, and the booking is left as it is.
 */
export type CancelFailureAction = 'recheck' | 'tell_user';

export function cancelFailureAction(status: number | null): CancelFailureAction {
  return status === 409 ? 'recheck' : 'tell_user';
}

/** The answer of a cancel request on a held booking. 'paid' means it must NOT be treated as cancelled. */
export type CancelResult = 'cancelled' | 'paid' | 'failed';

/** Why a booking was cancelled, as support sees it. */
export const CANCEL_REASON_CUSTOMER = 'Cancelled by customer';
export const CANCEL_REASON_LEFT = 'Left the payment page';
export const CANCEL_REASON_NOT_PAID = 'Payment not completed';

/**
 * Where the customer goes after pressing back on a held payment. Paid at the last moment: the confirmed page.
 * Anything else: Home. Even when the cancel could not be confirmed (offline), the customer must not be stuck
 * on this page, and the server frees an abandoned booking on its own.
 */
export type LeaveDestination = 'confirmed' | 'home';

export function leaveDestination(result: CancelResult): LeaveDestination {
  return result === 'paid' ? 'confirmed' : 'home';
}
