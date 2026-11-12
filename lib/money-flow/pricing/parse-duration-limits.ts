import { invalidResponse, isRecord, readWholeNumber } from '../read-helpers';
import type { DurationLimits } from './types';

/** Reads the booking-length limits. A shortest time longer than the longest time is refused. */
export function parseDurationLimits(data: unknown): DurationLimits {
  const root = isRecord(data) ? data : null;
  if (root === null) throw invalidResponse();
  const minMinutes = readWholeNumber(root['min_duration_minutes'], 1);
  const maxMinutes = readWholeNumber(root['max_duration_minutes'], 1);
  if (minMinutes > maxMinutes) throw invalidResponse();
  return { minMinutes, maxMinutes };
}
