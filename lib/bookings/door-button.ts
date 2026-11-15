import type { ActiveBooking } from './types';

/** The one thing the main button area shows. Exactly one of these is ever shown. */
export type DoorButton =
  | { readonly kind: 'open-door' }
  | { readonly kind: 'door-open' }
  | { readonly kind: 'check-out' }
  | { readonly kind: 'checkout-in-progress'; readonly canOpenDoor: boolean };

/**
 * Which button to show, following the phone app and decided only by what the server says, never by what this
 * screen thinks happened:
 *
 * - checkout already asked for: the booking is closing. The person can open the door again only while it is closed.
 * - door never opened: Open Door (the person must put their things in first).
 * - door open: no button, just "close the door to continue".
 * - door opened before and closed again: Check Out.
 */
export function doorButton(booking: Pick<ActiveBooking, 'doorStatus' | 'doorEverOpened' | 'checkoutRequestedAt'>): DoorButton {
  if (booking.checkoutRequestedAt !== null) {
    return { kind: 'checkout-in-progress', canOpenDoor: booking.doorStatus === 'closed' };
  }
  if (!booking.doorEverOpened) return { kind: 'open-door' };
  if (booking.doorStatus === 'open') return { kind: 'door-open' };
  return { kind: 'check-out' };
}
