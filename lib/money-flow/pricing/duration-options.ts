import { formatTime } from '@/lib/dates/format-date-time';
import type { DayHours, OperatingHours } from './types';

export const DURATION_STEP_MINUTES = 30;
export const QUICK_PICK_MINUTES = [60, 120, 240, 480] as const;
/**
 * The spare time a booking must leave before the station closes. This is the server's own rule
 * (BOOKING_END_BUFFER_MINUTES in the backend's operating-hours.util.ts): the server refuses a booking that ends
 * later than closing time minus this, so the page must never offer such a length. Keep the two numbers equal.
 */
export const BOOKING_END_BUFFER_MINUTES = 30;
const MINUTES_PER_DAY = 24 * 60;
const ALL_DAY_CLOSE_MINUTES = 23 * 60 + 59;
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'] as const;

function isDayHours(value: unknown): value is DayHours {
  if (typeof value !== 'object' || value === null) return false;
  const hours = value as Record<string, unknown>;
  return typeof hours['open'] === 'string' && typeof hours['close'] === 'string';
}

/**
 * Reads a station's opening hours, given as an object or as JSON text. Anything unreadable gives no hours
 * at all, which means "closed" rather than a crash; days that are not readable are left out.
 */
export function parseOperatingHours(value: unknown): OperatingHours {
  let raw: unknown = value;
  if (typeof value === 'string') {
    try {
      raw = JSON.parse(value);
    } catch {
      return {};
    }
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return {};
  const hours: Record<string, DayHours> = {};
  for (const [day, entry] of Object.entries(raw)) {
    if (isDayHours(entry)) hours[day.toLowerCase()] = { open: entry.open, close: entry.close };
  }
  return hours;
}

/** Today's closing time in minutes after midnight; null when the station has no readable hours today. */
function closingMinutesToday(hours: OperatingHours, now: Date): number | null {
  const today = hours[DAYS[now.getDay()] ?? ''];
  if (!today) return null;

  const [closeHour, closeMinute] = today.close.split(':').map(Number);
  if (closeHour === undefined || closeMinute === undefined || Number.isNaN(closeHour) || Number.isNaN(closeMinute)) {
    return null;
  }
  return closeHour * 60 + closeMinute;
}

/**
 * The longest booking that can start now: the minutes from now to the latest end time, which is closing time
 * minus the server's spare-time rule. 0 when closed today, when the closing time cannot be read, or when no
 * booking fits any more; 1,440 for a station open all day (closing at 23:59). Whole minutes, like the server,
 * which compares clock times to the minute. `now` can be given for tests.
 */
export function maxBookableMinutes(hours: OperatingHours, now: Date = new Date()): number {
  const closeMinutes = closingMinutesToday(hours, now);
  if (closeMinutes === null) return 0;
  if (closeMinutes === ALL_DAY_CLOSE_MINUTES) return MINUTES_PER_DAY;

  const latestEndMinutes = closeMinutes - BOOKING_END_BUFFER_MINUTES;
  return Math.max(0, latestEndMinutes - (now.getHours() * 60 + now.getMinutes()));
}

/**
 * The lengths a person can pick: every 30 minutes, from the first step that meets the server's minimum up to
 * the smaller of the server's maximum and the time left today. Never shorter than 30 minutes.
 */
export function generateDurationOptions(minMinutes: number, maxMinutes: number): number[] {
  const options: number[] = [];
  const first = Math.max(DURATION_STEP_MINUTES, Math.ceil(minMinutes / DURATION_STEP_MINUTES) * DURATION_STEP_MINUTES);
  for (let minutes = first; minutes <= maxMinutes; minutes += DURATION_STEP_MINUTES) {
    options.push(minutes);
  }
  return options;
}

/** The length to start on: one hour when it is on offer, otherwise the shortest; null when nothing is on offer. */
export function defaultDuration(options: readonly number[]): number | null {
  if (options.includes(60)) return 60;
  return options[0] ?? null;
}

/**
 * Keeps a chosen length valid when the choices change (time passes, the station gets closer to closing).
 * A length still on offer stays. Otherwise the longest length on offer that is not longer is used, else the
 * shortest; null when nothing is on offer.
 */
export function resolveSelectedMinutes(selected: number, options: readonly number[]): number | null {
  if (options.includes(selected)) return selected;
  const shorter = options.filter((minutes) => minutes < selected);
  const longestShorter = shorter[shorter.length - 1];
  if (longestShorter !== undefined) return longestShorter;
  return options[0] ?? null;
}

/** The quick-pick chips (1, 2, 4 and 8 hours) that are on offer. */
export function quickPicks(options: readonly number[]): number[] {
  return QUICK_PICK_MINUTES.filter((minutes) => options.includes(minutes));
}

/** For example "45 min", "1 hr", "1.5 hrs", "2 hrs". */
export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (rest === 0) return `${hours} hr${hours > 1 ? 's' : ''}`;
  if (rest === 30) return `${hours}.5 hrs`;
  return `${hours} hr ${rest} min`;
}

/** The clock time a booking of this length ends, if it started now. For example "07:41 pm". */
export function endTimeLabel(minutes: number, now: Date = new Date()): string {
  return formatTime(new Date(now.getTime() + minutes * 60_000).toISOString());
}

/**
 * The clock time a booking has to end by today, for example "09:30 pm". Nothing for a station open all day, and
 * nothing once that time has passed (the page then says there are no slots left).
 */
export function latestEndLabel(hours: OperatingHours, now: Date = new Date()): string | null {
  const closeMinutes = closingMinutesToday(hours, now);
  if (closeMinutes === null) return null;
  const left = maxBookableMinutes(hours, now);
  if (left <= 0 || left >= MINUTES_PER_DAY) return null;

  const latestEnd = new Date(now);
  latestEnd.setHours(0, closeMinutes - BOOKING_END_BUFFER_MINUTES, 0, 0);
  return formatTime(latestEnd.toISOString());
}
