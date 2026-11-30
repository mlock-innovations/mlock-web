import type { AppNotification } from './types';

export type NotificationTypeFilter = 'all' | 'booking' | 'wallet' | 'charges';

export interface NotificationTypeFilterOption {
  readonly key: NotificationTypeFilter;
  /** Looked up in the dictionary. */
  readonly labelKey: string;
  /** The server's reference types this option covers. Empty means every type. */
  readonly types: readonly string[];
}

/** The options in the "filter by type" sheet, in the phone app's order. */
export const NOTIFICATION_TYPE_FILTERS: readonly NotificationTypeFilterOption[] = [
  { key: 'all', labelKey: 'notifications.filter.all', types: [] },
  { key: 'booking', labelKey: 'notifications.filter.booking', types: ['booking'] },
  { key: 'wallet', labelKey: 'notifications.filter.wallet', types: ['wallet_topup', 'refund'] },
  { key: 'charges', labelKey: 'notifications.filter.charges', types: ['booking_due'] },
];

export interface NotificationFilter {
  readonly unreadOnly: boolean;
  readonly type: NotificationTypeFilter;
}

export const NO_FILTER: NotificationFilter = { unreadOnly: false, type: 'all' };

export function filtersActive(filter: NotificationFilter): boolean {
  return filter.unreadOnly || filter.type !== 'all';
}

/**
 * The notifications that match the filters. A notification with no type, or one this app does not know, only
 * shows under "All types", because it cannot be said to match a specific type.
 */
export function filterNotifications(items: readonly AppNotification[], filter: NotificationFilter): AppNotification[] {
  const option = NOTIFICATION_TYPE_FILTERS.find((candidate) => candidate.key === filter.type) ?? NOTIFICATION_TYPE_FILTERS[0];
  const types = option?.types ?? [];
  return items.filter((entry) => {
    if (filter.unreadOnly && entry.readAt !== null) return false;
    if (filter.type !== 'all' && !types.includes(entry.referenceType ?? '')) return false;
    return true;
  });
}

/** Below this many visible rows, an active filter keeps loading pages (same number as the phone app). */
export const MIN_VISIBLE_ROWS = 8;

/**
 * Whether to fetch another page because a filter is showing too few rows, so a filter never looks empty just
 * because its matches are on a later page. It never loads while a page is already loading, so it cannot loop.
 */
export function shouldLoadMoreForFilter(input: {
  readonly filterOn: boolean;
  readonly visibleCount: number;
  readonly hasNextPage: boolean;
  readonly isFetchingNextPage: boolean;
}): boolean {
  return input.filterOn && input.visibleCount < MIN_VISIBLE_ROWS && input.hasNextPage && !input.isFetchingNextPage;
}
