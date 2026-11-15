import type { ActiveBooking, DoorStatus } from './types';

/**
 * Puts a door change reported over the live connection into the cached booking. It only touches the booking
 * the report is about; for anything else (no booking cached, or another booking) it hands back exactly what it
 * was given, so nothing re-renders.
 */
export function applyDoorChange(
  cached: ActiveBooking | null | undefined,
  bookingId: string,
  change: { readonly doorStatus: DoorStatus; readonly doorEverOpened: boolean },
): ActiveBooking | null | undefined {
  if (!cached || cached.id !== bookingId) return cached;
  if (cached.doorStatus === change.doorStatus && cached.doorEverOpened === change.doorEverOpened) return cached;
  return { ...cached, doorStatus: change.doorStatus, doorEverOpened: change.doorEverOpened };
}
