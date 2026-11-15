import { isRecord } from '../read-helpers';

const DAYS_MONDAY_FIRST = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const;
const ALL_DAY_CLOSE_MINUTES = 23 * 60 + 59;

function readClock(value: unknown): number | null {
  if (typeof value !== 'string') return null;
  const [hours, minutes] = value.split(':').map(Number);
  if (hours === undefined || minutes === undefined || !Number.isFinite(hours) || !Number.isFinite(minutes)) return null;
  return hours * 60 + minutes;
}

/**
 * Is the station inside its opening hours right now? Follows the phone app exactly: the day is looked up by
 * name (the week starts on Monday), a day marked `closed` is closed, a missing or unreadable day or time is
 * closed (never a crash), the closing minute itself still counts as open, and a closing time of 23:59 means
 * open all day from the opening time. `operatingHours` is whatever the server sent. `now` can be given for tests.
 */
export function isOpenNow(operatingHours: unknown, now: Date = new Date()): boolean {
  if (!isRecord(operatingHours)) return false;
  const today = operatingHours[DAYS_MONDAY_FIRST[now.getDay() === 0 ? 6 : now.getDay() - 1] ?? ''];
  if (!isRecord(today) || today['closed'] === true) return false;
  const open = readClock(today['open']);
  const close = readClock(today['close']);
  if (open === null || close === null) return false;
  const current = now.getHours() * 60 + now.getMinutes();
  if (close === ALL_DAY_CLOSE_MINUTES) return current >= open;
  return current >= open && current <= close;
}
