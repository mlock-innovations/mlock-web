import type { DateLocale } from './date-locale';

const MS_PER_DAY = 86_400_000;

/** The words for the fixed headings, and the language the date headings are written in. */
export interface DayText {
  readonly today: string;
  readonly yesterday: string;
  readonly lastWeek: string;
  readonly earlierThisMonth: string;
  readonly lastMonth: string;
  /** For a time that cannot be read. */
  readonly earlier: string;
  readonly locale: DateLocale;
}

/** What headings said before they could be written in another language, and what tests and callers get by default. */
export const ENGLISH_DAY_TEXT: DayText = {
  today: 'Today',
  yesterday: 'Yesterday',
  lastWeek: 'Last week',
  earlierThisMonth: 'Earlier this month',
  lastMonth: 'Last month',
  earlier: 'Earlier',
  locale: 'en-IN',
};

/** Midnight at the start of the day the date falls on, in the person's own time zone. */
export function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/**
 * Groups a time into a readable heading for a list: Today, Yesterday, a weekday for the last week, then
 * Last week, Earlier this month, Last month, or the month name. The list is sorted newest first, so a
 * heading only ever moves "older" down the page. `now` can be given so tests do not depend on the clock, and
 * `text` carries the words and date language of the person's language (English when not given).
 */
export function dayLabel(iso: string, now: Date = new Date(), text: DayText = ENGLISH_DAY_TEXT): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return text.earlier;

  const diffDays = Math.round((startOfDay(now) - startOfDay(date)) / MS_PER_DAY);

  if (diffDays <= 0) return text.today;
  if (diffDays === 1) return text.yesterday;
  if (diffDays < 7) {
    return date.toLocaleDateString(text.locale, { weekday: 'short', day: 'numeric', month: 'short' });
  }
  if (diffDays < 14) return text.lastWeek;

  const sameYear = date.getFullYear() === now.getFullYear();
  if (sameYear && date.getMonth() === now.getMonth()) return text.earlierThisMonth;

  const monthsAgo = (now.getFullYear() - date.getFullYear()) * 12 + (now.getMonth() - date.getMonth());
  if (monthsAgo === 1) return text.lastMonth;

  return date.toLocaleDateString(text.locale, sameYear ? { month: 'long' } : { month: 'long', year: 'numeric' });
}
