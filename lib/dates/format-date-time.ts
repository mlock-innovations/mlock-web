import type { DateLocale } from './date-locale';

const SHOWN_WHEN_UNREADABLE = '—';

const DATE_TIME: Intl.DateTimeFormatOptions = {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
};

const TIME_ONLY: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit', hour12: true };

/** For example "02 Nov 2026, 07:41 pm". A time we cannot read shows a dash, never "Invalid Date". */
export function formatDateTime(iso: string, locale: DateLocale = 'en-IN'): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? SHOWN_WHEN_UNREADABLE : date.toLocaleString(locale, DATE_TIME);
}

/** For example "07:41 pm". */
export function formatTime(iso: string, locale: DateLocale = 'en-IN'): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? SHOWN_WHEN_UNREADABLE : date.toLocaleTimeString(locale, TIME_ONLY);
}
