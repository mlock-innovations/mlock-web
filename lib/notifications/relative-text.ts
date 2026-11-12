import { detailDate, type DetailLocale } from '@/lib/bookings/detail-dates';
import type { RelativeTime } from './relative-time';

/** The part of the translate function this needs: a dictionary key, and a number for the time words. */
export type Translate = (key: string, options?: { n: number }) => string;

/**
 * The words for how long ago a notification arrived: "Just now", "5m ago", "3d ago", or a date from a week on.
 * A time that cannot be read gives nothing, so a wrong time is never shown.
 */
export function relativeTimeText(time: RelativeTime, t: Translate, locale: DetailLocale): string {
  switch (time.kind) {
    case 'just-now':
      return t('notifications.time.justNow');
    case 'minutes':
      return t('notifications.time.minutes', { n: time.n });
    case 'hours':
      return t('notifications.time.hours', { n: time.n });
    case 'days':
      return t('notifications.time.days', { n: time.n });
    case 'date':
      return detailDate(time.iso, locale) ?? '';
    case 'unknown':
      return '';
  }
}
