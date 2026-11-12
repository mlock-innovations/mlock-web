'use client';

import { useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import type { DayText } from '@/lib/dates/day-label';
import {
  filterNotifications,
  filtersActive,
  NO_FILTER,
  shouldLoadMoreForFilter,
  type NotificationFilter,
  type NotificationTypeFilter,
} from '@/lib/notifications/filters';
import { buildNotificationRows, type NotificationRow } from '@/lib/notifications/rows';
import type { AppNotification } from '@/lib/notifications/types';
import { useNotificationActions } from '@/lib/notifications/use-notification-actions';
import { useNotifications } from '@/lib/notifications/use-notifications';
import { useAuth } from '@/lib/useAuth';

/**
 * What to show when the list has no rows: nothing special, an empty inbox, a search for matches, no match, or
 * a search that stopped because a page failed to load.
 */
export type NotificationsEmptyState = 'none' | 'empty' | 'searching' | 'no-match' | 'load-failed';

export interface NotificationsScreenModel {
  status: 'loading' | 'error' | 'ready';
  rows: NotificationRow[];
  filter: NotificationFilter;
  filtersOn: boolean;
  emptyState: NotificationsEmptyState;
  /** True while any loaded notification is unread (so "Mark all read" is offered), whatever the filters hide. */
  hasUnread: boolean;
  hasMore: boolean;
  loadingMore: boolean;
  /** True when the last request for more notifications failed and is not being retried right now. */
  loadMoreFailed: boolean;
  markingAll: boolean;
  setUnreadOnly: (unreadOnly: boolean) => void;
  setType: (type: NotificationTypeFilter) => void;
  clearFilters: () => void;
  loadMore: () => void;
  retry: () => void;
  openRow: (item: AppNotification) => void;
  markAllRead: () => void;
}

export function useNotificationsScreen(dayText?: DayText): NotificationsScreenModel {
  const query = useNotifications();
  const { token } = useAuth();
  // Rows only exist once the inbox has loaded, which needs a token, so '' is never actually sent.
  const actions = useNotificationActions({ api, token: token ?? '' });
  const [filter, setFilter] = useState<NotificationFilter>(NO_FILTER);

  const { data, isError, hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage, refetch } = query;

  const all = useMemo(() => data?.pages.flatMap((page) => page.items) ?? [], [data]);
  const visible = useMemo(() => filterNotifications(all, filter), [all, filter]);
  const rows = useMemo(() => buildNotificationRows(visible, undefined, dayText), [visible, dayText]);
  const filtersOn = filtersActive(filter);

  // A filter must never look empty just because its matches are on a later page. After a page fails to load it
  // stops, so a broken connection cannot make this ask again and again.
  useEffect(() => {
    if (isFetchNextPageError) return;
    if (shouldLoadMoreForFilter({ filterOn: filtersOn, visibleCount: visible.length, hasNextPage, isFetchingNextPage })) {
      void fetchNextPage();
    }
  }, [filtersOn, visible.length, hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage]);

  let status: NotificationsScreenModel['status'] = 'ready';
  if (data === undefined) status = isError ? 'error' : 'loading';

  let emptyState: NotificationsEmptyState = 'none';
  if (visible.length === 0) {
    if (filtersOn && all.length > 0) {
      // While a retry is running the old error is still reported, so "loading" has to win over "failed".
      if (isFetchingNextPage) emptyState = 'searching';
      else if (isFetchNextPageError) emptyState = 'load-failed';
      else emptyState = hasNextPage ? 'searching' : 'no-match';
    } else {
      emptyState = 'empty';
    }
  }

  return {
    status,
    rows,
    filter,
    filtersOn,
    emptyState,
    hasUnread: all.some((entry) => entry.readAt === null),
    hasMore: hasNextPage,
    loadingMore: isFetchingNextPage,
    loadMoreFailed: isFetchNextPageError && !isFetchingNextPage,
    markingAll: actions.markingAll,
    setUnreadOnly: (unreadOnly) => setFilter((current) => ({ ...current, unreadOnly })),
    setType: (type) => setFilter((current) => ({ ...current, type })),
    clearFilters: () => setFilter(NO_FILTER),
    loadMore: () => {
      if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
    },
    retry: () => {
      void refetch();
    },
    openRow: (item) => {
      if (item.readAt === null) void actions.markRead(item.id);
    },
    markAllRead: () => {
      void actions.markAllRead();
    },
  };
}
