import { dayLabel } from '@/lib/dates/day-label';
import type { DayText } from '@/lib/dates/day-label';
import { splitDues } from './pay-options';
import type { Due, WalletCharge } from './types';

export type DuesHistoryRow =
  | { readonly kind: 'header'; readonly key: string; readonly label: string }
  | { readonly kind: 'due'; readonly key: string; readonly due: Due }
  | { readonly kind: 'wallet'; readonly key: string; readonly charge: WalletCharge };

type Entry =
  | { readonly kind: 'due'; readonly key: string; readonly at: string; readonly due: Due }
  | { readonly kind: 'wallet'; readonly key: string; readonly at: string; readonly charge: WalletCharge };

/** A time that cannot be read sorts as the oldest, so it sinks to the bottom instead of breaking the order. */
function timeOf(iso: string): number {
  const time = new Date(iso).getTime();
  return Number.isNaN(time) ? Number.NEGATIVE_INFINITY : time;
}

function newestFirst(a: Entry, b: Entry): number {
  const timeA = timeOf(a.at);
  const timeB = timeOf(b.at);
  if (timeA === timeB) return 0;
  return timeB > timeA ? 1 : -1;
}

/**
 * The "Previous charges" list, as the phone app builds it: charges that are cleared or waived, together with
 * charges the wallet paid in full at the time, newest first, with a heading (Today, Yesterday, ...) above each
 * run from the same day. Pending charges are not here; they are shown above as things to pay.
 * `now` can be given so tests do not depend on the clock.
 */
export function buildDuesHistoryRows(input: {
  readonly dues: readonly Due[];
  readonly walletCharges: readonly WalletCharge[];
  readonly now?: Date;
  readonly dayText?: DayText;
}): DuesHistoryRow[] {
  const { history } = splitDues(input.dues);
  const entries: Entry[] = [
    ...history.map((due): Entry => ({ kind: 'due', key: due.id, at: due.createdAt, due })),
    // The "w-" prefix keeps a wallet charge's key apart from a charge that happens to share its id.
    ...input.walletCharges.map((charge): Entry => ({ kind: 'wallet', key: `w-${charge.id}`, at: charge.createdAt, charge })),
  ].sort(newestFirst);

  const rows: DuesHistoryRow[] = [];
  let lastLabel = '';
  for (const entry of entries) {
    const label = dayLabel(entry.at, input.now, input.dayText);
    if (label !== lastLabel) {
      rows.push({ kind: 'header', key: `h-${entry.key}`, label });
      lastLabel = label;
    }
    rows.push(entry.kind === 'due' ? { kind: 'due', key: entry.key, due: entry.due } : { kind: 'wallet', key: entry.key, charge: entry.charge });
  }
  return rows;
}
