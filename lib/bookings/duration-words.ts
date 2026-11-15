import { durationParts } from './detail-facts';

/** A text key and the numbers it needs, so the screen can write the length in the person's language. */
export interface DurationWords {
  readonly key: string;
  readonly params: Readonly<Record<string, number>>;
}

/** "45 min", "1 hr", "2 hrs", "2 hr 15 min": the way the phone app writes a length of time. */
export function durationWords(totalMinutes: number): DurationWords {
  const { hours, minutes } = durationParts(totalMinutes);
  if (hours === 0) return { key: 'bookings.durationMinutes', params: { minutes } };
  if (minutes === 0) return { key: hours > 1 ? 'bookings.detail.durationHours' : 'bookings.detail.durationHour', params: { hours } };
  return { key: 'bookings.detail.durationHoursMinutes', params: { hours, minutes } };
}
