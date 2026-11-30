import { dayLabel } from '@/lib/dates/day-label';
import type { DayText } from '@/lib/dates/day-label';
import type { HistoryItem } from './types';

export type HistoryRow =
  | { readonly kind: 'header'; readonly key: string; readonly label: string }
  | { readonly kind: 'item'; readonly key: string; readonly item: HistoryItem };

/** The key a screen uses to tell rows apart. Unique across sources, because ids only are unique per source. */
export function historyItemKey(item: HistoryItem): string {
  return `${item.source}-${item.data.id}`;
}

/** Puts a heading (Today, Yesterday, ...) above each run of items from the same day. Items must be newest first. */
export function groupByDay(
  items: readonly HistoryItem[],
  now: Date = new Date(),
  dayText?: DayText,
): HistoryRow[] {
  const rows: HistoryRow[] = [];
  let lastLabel = '';
  for (const item of items) {
    const label = dayLabel(new Date(item.sortTime).toISOString(), now, dayText);
    if (label !== lastLabel) {
      rows.push({ kind: 'header', key: `h-${rows.length}-${label}`, label });
      lastLabel = label;
    }
    rows.push({ kind: 'item', key: historyItemKey(item), item });
  }
  return rows;
}
