import type { TransactionIconKey } from '../labels/transaction-labels';
import type { HistoryItem } from './types';

export type TxCategory = 'topups' | 'booking' | 'charges' | 'refunds' | 'adjustments';
export type TxFilter = 'all' | TxCategory;
export type FlowFilter = 'all' | 'in' | 'out';

export interface TxFilterOption {
  readonly key: TxFilter;
  /** The dictionary key of the words shown for this choice, so the screen can translate it. */
  readonly labelKey: string;
  /** A name, not a drawing; the screen maps it to an icon. */
  readonly iconKey: TransactionIconKey | 'apps';
}

/** The "type" choices, in the order the phone app shows them. */
export const TX_FILTERS: readonly TxFilterOption[] = [
  { key: 'all', labelKey: 'wallet.filter.type.all', iconKey: 'apps' },
  { key: 'topups', labelKey: 'wallet.filter.type.topups', iconKey: 'add' },
  { key: 'booking', labelKey: 'wallet.filter.type.booking', iconKey: 'booking' },
  { key: 'charges', labelKey: 'wallet.filter.type.charges', iconKey: 'charge' },
  { key: 'refunds', labelKey: 'wallet.filter.type.refunds', iconKey: 'refund' },
  { key: 'adjustments', labelKey: 'wallet.filter.type.adjustments', iconKey: 'admin-debit' },
];

export interface FlowFilterOption {
  readonly key: FlowFilter;
  readonly labelKey: string;
}

/** The "money in or out" choices, in the order the phone app shows them. */
export const FLOW_FILTERS: readonly FlowFilterOption[] = [
  { key: 'all', labelKey: 'wallet.filter.flow.all' },
  { key: 'in', labelKey: 'wallet.filter.flow.in' },
  { key: 'out', labelKey: 'wallet.filter.flow.out' },
];

/**
 * Below this many visible rows, an active filter keeps loading the next page, so a filter never looks
 * empty only because the matching lines are on an older page.
 */
export const MIN_VISIBLE_ROWS = 8;

/** Which type-filter an item belongs to; null for a kind we do not know (it shows only under "All types"). */
export function itemCategory(item: HistoryItem): TxCategory | null {
  if (item.source === 'razorpay') return 'booking';
  if (item.source === 'charge') return 'charges';
  switch (item.data.type) {
    case 'credit_topup':
      return 'topups';
    case 'debit_booking':
      return 'booking';
    case 'debit_booking_due':
      return 'charges';
    case 'credit_refund':
    case 'credit_cashback':
      return 'refunds';
    case 'credit_admin':
    case 'debit_admin':
      return 'adjustments';
    default:
      return null;
  }
}

/** True when money came INTO the wallet: any wallet line whose type starts with credit_. */
export function isMoneyIn(item: HistoryItem): boolean {
  return item.source === 'wallet' && item.data.type.startsWith('credit_');
}

export interface HistoryFilters {
  readonly flow: FlowFilter;
  readonly type: TxFilter;
}

/** Keeps the items that match both choices: money in or out, and the type. */
export function applyHistoryFilters(items: readonly HistoryItem[], filters: HistoryFilters): HistoryItem[] {
  return items.filter((item) => {
    if (filters.flow === 'in' && !isMoneyIn(item)) return false;
    if (filters.flow === 'out' && isMoneyIn(item)) return false;
    if (filters.type !== 'all' && itemCategory(item) !== filters.type) return false;
    return true;
  });
}

export function areFiltersActive(filters: HistoryFilters): boolean {
  return filters.flow !== 'all' || filters.type !== 'all';
}

/** True when an active filter shows too few rows and there is an older page to load. */
export function shouldLoadMoreForFilters(input: {
  readonly filtersActive: boolean;
  readonly visibleCount: number;
  readonly hasNextPage: boolean;
  readonly isFetchingNextPage: boolean;
}): boolean {
  return (
    input.filtersActive &&
    input.visibleCount < MIN_VISIBLE_ROWS &&
    input.hasNextPage &&
    !input.isFetchingNextPage
  );
}
