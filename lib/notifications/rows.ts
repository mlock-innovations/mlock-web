import { dayLabel } from '@/lib/dates/day-label';
import type { DayText } from '@/lib/dates/day-label';
import type { AppNotification } from './types';

export type NotificationRow =
  | { readonly kind: 'header'; readonly key: string; readonly label: string }
  | { readonly kind: 'item'; readonly key: string; readonly item: AppNotification };

/**
 * The inbox as a list with a heading (Today, Yesterday, ...) above each run from the same day. It keeps the
 * order it is given and never re-sorts: the server already sends newest first, as the phone app relies on.
 * `now` can be given so tests do not depend on the clock.
 */
export function buildNotificationRows(
  items: readonly AppNotification[],
  now: Date = new Date(),
  dayText?: DayText,
): NotificationRow[] {
  const rows: NotificationRow[] = [];
  let lastLabel = '';
  for (const item of items) {
    const label = dayLabel(item.createdAt, now, dayText);
    if (label !== lastLabel) {
      rows.push({ kind: 'header', key: `h-${rows.length}-${label}`, label });
      lastLabel = label;
    }
    rows.push({ kind: 'item', key: item.id, item });
  }
  return rows;
}
