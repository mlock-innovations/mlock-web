/** What the live connection tells a screen after it has already updated the cached booking. */
export interface BookingRealtimeEvent {
  readonly kind: 'door_changed' | 'booking_changed';
  readonly bookingId: string;
  /** For booking_changed: why, for example "door_opened" or "unlock_failed". */
  readonly reason?: string;
}

const UNLOCK_FAILURE_REASONS: ReadonlySet<string> = new Set(['unlock_failed', 'force_unlock_failed']);

/** True when the station could not open the door, so the screen stops waiting and says so. */
export function isUnlockFailure(event: BookingRealtimeEvent): boolean {
  return event.kind === 'booking_changed' && event.reason !== undefined && UNLOCK_FAILURE_REASONS.has(event.reason);
}
