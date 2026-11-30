import type { ActiveBooking } from './types';

export interface CheckoutWatcher {
  /**
   * Call with what the screen knows about the current booking each time that changes: a booking, null when the
   * server says there is none, or undefined when it is not known (still loading, or the last look failed).
   * Answers "finished" exactly once, when a booking that was closing (checkout asked for) is no longer there.
   */
  observe(booking: ActiveBooking | null | undefined): 'finished' | null;
}

/**
 * Checkout does not complete the booking: it unlocks the door, and the server completes the booking when the
 * door closes, at which point it is no longer the "current" booking. So a booking that was closing and then
 * is gone means the person has checked out. "Not known" is never taken as "gone".
 */
export function createCheckoutWatcher(): CheckoutWatcher {
  let wasClosing = false;
  return {
    observe(booking) {
      if (booking === undefined) return null;
      if (booking !== null) {
        wasClosing = booking.checkoutRequestedAt !== null;
        return null;
      }
      if (!wasClosing) return null;
      wasClosing = false;
      return 'finished';
    },
  };
}
