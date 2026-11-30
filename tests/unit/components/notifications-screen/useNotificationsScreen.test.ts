import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useNotificationsScreen } from '@/components/notifications-screen/useNotificationsScreen';
import type { AppNotification } from '@/lib/notifications/types';

const state = vi.hoisted(() => ({
  query: {} as Record<string, unknown>,
  actions: {} as Record<string, unknown>,
}));

vi.mock('@/lib/notifications/use-notifications', () => ({ useNotifications: () => state.query }));
vi.mock('@/lib/notifications/use-notification-actions', () => ({ useNotificationActions: () => state.actions }));
vi.mock('@/lib/useAuth', () => ({ useAuth: () => ({ token: 'tok', ready: true }) }));
vi.mock('@/lib/api', () => ({ api: { get: vi.fn(), post: vi.fn() } }));

function entry(id: string, over: Partial<AppNotification> = {}): AppNotification {
  return { id, title: `Title ${id}`, body: 'Body', referenceType: null, readAt: null, createdAt: '2026-11-02T10:00:00Z', ...over };
}

function setup(items: AppNotification[], over: Record<string, unknown> = {}) {
  const fetchNextPage = vi.fn();
  const refetch = vi.fn();
  const markRead = vi.fn();
  const markAllRead = vi.fn();
  state.query = {
    data: { pages: [{ items, nextOffset: null }] },
    isError: false,
    refetch,
    fetchNextPage,
    hasNextPage: false,
    isFetchingNextPage: false,
    isFetchNextPageError: false,
    ...over,
  };
  state.actions = { markRead, markAllRead, markingAll: false };
  const hook = renderHook(() => useNotificationsScreen());
  return { ...hook, fetchNextPage, refetch, markRead, markAllRead };
}

type Screen = ReturnType<typeof useNotificationsScreen>;
const itemIds = (screen: Screen) => screen.rows.flatMap((row) => (row.kind === 'item' ? [row.item.id] : []));
const kinds = (screen: Screen) => screen.rows.map((row) => (row.kind === 'item' ? row.item.id : 'H'));

describe('useNotificationsScreen: status', () => {
  it('is loading while nothing has arrived yet', () => {
    const { result } = setup([], { data: undefined });
    expect(result.current.status).toBe('loading');
  });

  it('is an error when nothing arrived and the request failed', () => {
    const { result } = setup([], { data: undefined, isError: true });
    expect(result.current.status).toBe('error');
  });

  it('is ready once the inbox has arrived, even when it is empty', () => {
    const { result } = setup([]);
    expect(result.current.status).toBe('ready');
  });

  it('keeps showing the list when a later refresh fails', () => {
    const { result } = setup([entry('a')], { isError: true });
    expect(result.current.status).toBe('ready');
    expect(itemIds(result.current)).toEqual(['a']);
  });

  it('retry asks the server again', () => {
    const { result, refetch } = setup([], { data: undefined, isError: true });
    act(() => result.current.retry());
    expect(refetch).toHaveBeenCalledTimes(1);
  });
});

describe('useNotificationsScreen: rows', () => {
  it('puts a day heading above notifications from the same day', () => {
    const { result } = setup([entry('a'), entry('b'), entry('c')]);
    expect(kinds(result.current)).toEqual(['H', 'a', 'b', 'c']);
  });

  it('starts a new heading when the day changes', () => {
    const { result } = setup([entry('a'), entry('b', { createdAt: '2026-10-20T10:00:00Z' })]);
    expect(kinds(result.current)).toEqual(['H', 'a', 'H', 'b']);
  });

  it('joins every loaded page into one list, in order', () => {
    const { result } = setup([], {
      data: {
        pages: [
          { items: [entry('a')], nextOffset: 20 },
          { items: [entry('b')], nextOffset: null },
        ],
      },
    });
    expect(itemIds(result.current)).toEqual(['a', 'b']);
  });
});

describe('useNotificationsScreen: filters', () => {
  const mixed = [
    entry('unread-booking', { referenceType: 'booking' }),
    entry('read-booking', { referenceType: 'booking', readAt: '2026-11-02T11:00:00Z' }),
    entry('unread-refund', { referenceType: 'refund' }),
  ];

  it('starts with no filter', () => {
    const { result } = setup(mixed);
    expect(result.current.filter).toEqual({ unreadOnly: false, type: 'all' });
    expect(result.current.filtersOn).toBe(false);
    expect(itemIds(result.current)).toEqual(['unread-booking', 'read-booking', 'unread-refund']);
  });

  it('shows only unread notifications when Unread is chosen, and everything again for All', () => {
    const { result } = setup(mixed);
    act(() => result.current.setUnreadOnly(true));
    expect(itemIds(result.current)).toEqual(['unread-booking', 'unread-refund']);
    act(() => result.current.setUnreadOnly(false));
    expect(itemIds(result.current)).toHaveLength(3);
  });

  it('shows only the chosen type', () => {
    const { result } = setup(mixed);
    act(() => result.current.setType('wallet'));
    expect(itemIds(result.current)).toEqual(['unread-refund']);
    expect(result.current.filtersOn).toBe(true);
  });

  it('combines Unread with a type', () => {
    const { result } = setup(mixed);
    act(() => {
      result.current.setUnreadOnly(true);
      result.current.setType('booking');
    });
    expect(itemIds(result.current)).toEqual(['unread-booking']);
  });

  it('clears both filters at once', () => {
    const { result } = setup(mixed);
    act(() => {
      result.current.setUnreadOnly(true);
      result.current.setType('booking');
    });
    act(() => result.current.clearFilters());
    expect(result.current.filter).toEqual({ unreadOnly: false, type: 'all' });
    expect(itemIds(result.current)).toHaveLength(3);
  });
});

describe('useNotificationsScreen: what an empty list says', () => {
  it('says nothing is wrong while rows are showing', () => {
    const { result } = setup([entry('a')]);
    expect(result.current.emptyState).toBe('none');
  });

  it('says there are no notifications yet for an empty inbox', () => {
    const { result } = setup([]);
    expect(result.current.emptyState).toBe('empty');
  });

  it('still says "no notifications yet" for an empty inbox with a filter on', () => {
    const { result } = setup([]);
    act(() => result.current.setUnreadOnly(true));
    expect(result.current.emptyState).toBe('empty');
  });

  it('says nothing matches when a filter hides everything and there is nothing more to load', () => {
    const { result } = setup([entry('a', { readAt: '2026-11-02T11:00:00Z' })]);
    act(() => result.current.setUnreadOnly(true));
    expect(result.current.emptyState).toBe('no-match');
  });

  it('says it is still looking while more pages could hold a match', () => {
    const { result } = setup([entry('a', { readAt: '2026-11-02T11:00:00Z' })], { hasNextPage: true });
    act(() => result.current.setUnreadOnly(true));
    expect(result.current.emptyState).toBe('searching');
  });
});

describe('useNotificationsScreen: a page that failed to load', () => {
  const readItem = entry('a', { readAt: '2026-11-02T11:00:00Z' });

  it('says loading more failed, instead of searching forever, when a filter hides everything', () => {
    const { result } = setup([readItem], { hasNextPage: true, isFetchNextPageError: true });
    act(() => result.current.setUnreadOnly(true));
    expect(result.current.emptyState).toBe('load-failed');
  });

  it('reports whether the last request for more failed', () => {
    expect(setup([entry('a')], { isFetchNextPageError: true }).result.current.loadMoreFailed).toBe(true);
    expect(setup([entry('a')]).result.current.loadMoreFailed).toBe(false);
  });
});

describe('useNotificationsScreen: loading more pages', () => {
  const readItem = entry('a', { readAt: '2026-11-02T11:00:00Z' });

  it('loads the next page by itself when a filter shows too few rows', () => {
    const { result, fetchNextPage } = setup([readItem], { hasNextPage: true });
    act(() => result.current.setUnreadOnly(true));
    expect(fetchNextPage).toHaveBeenCalled();
  });

  it('does not load by itself when no filter is on', () => {
    const { fetchNextPage } = setup([readItem], { hasNextPage: true });
    expect(fetchNextPage).not.toHaveBeenCalled();
  });

  it('does not load by itself while a page is already loading', () => {
    const { result, fetchNextPage } = setup([readItem], { hasNextPage: true, isFetchingNextPage: true });
    act(() => result.current.setUnreadOnly(true));
    expect(fetchNextPage).not.toHaveBeenCalled();
  });

  it('does not keep retrying by itself after a page failed to load', () => {
    const { result, fetchNextPage } = setup([readItem], { hasNextPage: true, isFetchNextPageError: true });
    act(() => result.current.setUnreadOnly(true));
    expect(fetchNextPage).not.toHaveBeenCalled();
  });

  it('does not load by itself once the filter already shows enough rows', () => {
    const many = Array.from({ length: 8 }, (_, index) => entry(`n${index}`));
    const { result, fetchNextPage } = setup(many, { hasNextPage: true });
    act(() => result.current.setUnreadOnly(true));
    expect(fetchNextPage).not.toHaveBeenCalled();
  });

  it('loads the next page when asked, only if there is one and none is loading', () => {
    const first = setup([entry('a')], { hasNextPage: true });
    act(() => first.result.current.loadMore());
    expect(first.fetchNextPage).toHaveBeenCalledTimes(1);

    const noMore = setup([entry('a')], { hasNextPage: false });
    act(() => noMore.result.current.loadMore());
    expect(noMore.fetchNextPage).not.toHaveBeenCalled();

    const busy = setup([entry('a')], { hasNextPage: true, isFetchingNextPage: true });
    act(() => busy.result.current.loadMore());
    expect(busy.fetchNextPage).not.toHaveBeenCalled();
  });

  it('reports that more can be loaded, and that it is loading', () => {
    const { result } = setup([entry('a')], { hasNextPage: true, isFetchingNextPage: true });
    expect(result.current.hasMore).toBe(true);
    expect(result.current.loadingMore).toBe(true);
  });
});

describe('useNotificationsScreen: reading', () => {
  it('marks an unread notification as read when it is opened', () => {
    const { result, markRead } = setup([entry('a')]);
    act(() => result.current.openRow(entry('a')));
    expect(markRead).toHaveBeenCalledWith('a');
  });

  it('does nothing when an already-read notification is opened', () => {
    const { result, markRead } = setup([entry('a')]);
    act(() => result.current.openRow(entry('a', { readAt: '2026-11-02T11:00:00Z' })));
    expect(markRead).not.toHaveBeenCalled();
  });

  it('offers "Mark all read" only while something loaded is unread', () => {
    expect(setup([entry('a')]).result.current.hasUnread).toBe(true);
    expect(setup([entry('a', { readAt: '2026-11-02T11:00:00Z' })]).result.current.hasUnread).toBe(false);
    expect(setup([]).result.current.hasUnread).toBe(false);
  });

  it('still offers "Mark all read" when a filter hides the unread ones', () => {
    const { result } = setup([entry('a'), entry('b', { referenceType: 'refund', readAt: '2026-11-02T11:00:00Z' })]);
    act(() => result.current.setType('wallet'));
    expect(result.current.hasUnread).toBe(true);
  });

  it('marks everything as read when asked', () => {
    const { result, markAllRead } = setup([entry('a')]);
    act(() => result.current.markAllRead());
    expect(markAllRead).toHaveBeenCalledTimes(1);
  });
});
