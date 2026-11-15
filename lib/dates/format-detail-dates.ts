import type { DateLocale } from './date-locale';

const SHOWN_WHEN_UNREADABLE = '—';

const LONG_DATE: Intl.DateTimeFormatOptions = {
  weekday: 'long',
  day: '2-digit',
  month: 'long',
  year: 'numeric',
};

const TIME_WITH_SECONDS: Intl.DateTimeFormatOptions = {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: true,
};

const DATE_TIME_WITH_SECONDS: Intl.DateTimeFormatOptions = {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  ...TIME_WITH_SECONDS,
};

function readDate(iso: string): Date | null {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** For example "Sunday, 08 November 2026". A time we cannot read shows a dash, never "Invalid Date". */
export function formatLongDate(iso: string, locale: DateLocale = 'en-IN'): string {
  const date = readDate(iso);
  return date === null ? SHOWN_WHEN_UNREADABLE : date.toLocaleDateString(locale, LONG_DATE);
}

/** For example "07:41:05 pm". */
export function formatTimeWithSeconds(iso: string, locale: DateLocale = 'en-IN'): string {
  const date = readDate(iso);
  return date === null ? SHOWN_WHEN_UNREADABLE : date.toLocaleTimeString(locale, TIME_WITH_SECONDS);
}

/** For example "08 Nov 2026, 07:41:05 pm". */
export function formatDateTimeWithSeconds(iso: string, locale: DateLocale = 'en-IN'): string {
  const date = readDate(iso);
  return date === null ? SHOWN_WHEN_UNREADABLE : date.toLocaleString(locale, DATE_TIME_WITH_SECONDS);
}
