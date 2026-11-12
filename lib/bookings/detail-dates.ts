import { dateLocale } from '@/lib/dates/date-locale';
import type { DateLocale } from '@/lib/dates/date-locale';

export type DetailLocale = DateLocale;

/** Hindi dates when the app is in Hindi, Indian English otherwise. */
export function detailLocale(language: string): DetailLocale {
  return dateLocale(language);
}

function readTime(iso: string | null): Date | null {
  if (iso === null || iso === '') return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** "03 Nov 2026", or nothing when there is no readable time (never "Invalid Date"). */
export function detailDate(iso: string | null, locale: DetailLocale): string | null {
  const date = readTime(iso);
  return date === null ? null : date.toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric' });
}

/** "03 Nov 2026, 09:55 am", or nothing when there is no readable time. */
export function detailDateTime(iso: string | null, locale: DetailLocale): string | null {
  const date = readTime(iso);
  return date === null
    ? null
    : date.toLocaleString(locale, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true });
}
