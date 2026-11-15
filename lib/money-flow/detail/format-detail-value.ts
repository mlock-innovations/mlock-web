import { dateLocale } from '@/lib/dates/date-locale';
import { formatDateTimeWithSeconds, formatLongDate, formatTimeWithSeconds } from '@/lib/dates/format-detail-dates';
import type { DetailValue } from './view-types';

/** Writes the date or time a detail row carries in the language the app is in now. */
export function formatDetailDate(value: Extract<DetailValue, { kind: 'date' }>, language: string): string {
  const locale = dateLocale(language);
  switch (value.style) {
    case 'longDate':
      return formatLongDate(value.iso, locale);
    case 'time':
      return formatTimeWithSeconds(value.iso, locale);
    case 'dateTime':
      return formatDateTimeWithSeconds(value.iso, locale);
  }
}
