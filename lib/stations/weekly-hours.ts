import { isRecord } from '../money-flow/read-helpers';

const WEEK = [
  ['monday', 'Mon'],
  ['tuesday', 'Tue'],
  ['wednesday', 'Wed'],
  ['thursday', 'Thu'],
  ['friday', 'Fri'],
  ['saturday', 'Sat'],
  ['sunday', 'Sun'],
] as const;

export interface DayRow {
  readonly day: string;
  readonly short: string;
  readonly isToday: boolean;
  /** "09:00 – 21:00", or null when the station is closed that day. */
  readonly hours: string | null;
}

/**
 * The seven days for the "Operating Hours" card, Monday first. A day that is missing, marked closed, or whose
 * times cannot be read is "closed" (null), exactly as the open/closed badge treats it.
 */
export function readWeeklyHours(operatingHours: unknown, now: Date = new Date()): DayRow[] {
  const hours = isRecord(operatingHours) ? operatingHours : {};
  const todayIndex = now.getDay() === 0 ? 6 : now.getDay() - 1;
  return WEEK.map(([day, short], index) => {
    const entry = hours[day];
    const open = isRecord(entry) && entry['closed'] !== true ? entry['open'] : undefined;
    const close = isRecord(entry) ? entry['close'] : undefined;
    const readable = typeof open === 'string' && open !== '' && typeof close === 'string' && close !== '';
    return { day, short, isToday: index === todayIndex, hours: readable ? `${open} – ${close}` : null };
  });
}
