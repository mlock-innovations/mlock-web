import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import '@/lib/i18n';
import { NotificationsScreen } from '@/components/notifications-screen/NotificationsScreen';
import type { NotificationsScreenModel } from '@/components/notifications-screen/useNotificationsScreen';
import { NO_FILTER } from '@/lib/notifications/filters';
import type { AppNotification } from '@/lib/notifications/types';

const state = vi.hoisted(() => ({ model: {} as unknown }));

vi.mock('@/components/notifications-screen/useNotificationsScreen', () => ({
  useNotificationsScreen: () => state.model,
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function entry(id: string, over: Partial<AppNotification> = {}): AppNotification {
  return { id, title: `Title ${id}`, body: `Body ${id}`, referenceType: 'booking', readAt: null, createdAt: '2026-11-02T10:00:00Z', ...over };
}

function setup(over: Partial<NotificationsScreenModel> = {}) {
  const model: NotificationsScreenModel = {
    status: 'ready',
    rows: [
      { kind: 'header', key: 'h-0-Today', label: 'Today' },
      { kind: 'item', key: 'a', item: entry('a') },
      { kind: 'item', key: 'b', item: entry('b', { readAt: '2026-11-02T11:00:00Z' }) },
    ],
    filter: NO_FILTER,
    filtersOn: false,
    emptyState: 'none',
    hasUnread: true,
    hasMore: false,
    loadingMore: false,
    loadMoreFailed: false,
    markingAll: false,
    setUnreadOnly: vi.fn(),
    setType: vi.fn(),
    clearFilters: vi.fn(),
    loadMore: vi.fn(),
    retry: vi.fn(),
    openRow: vi.fn(),
    markAllRead: vi.fn(),
    ...over,
  };
  state.model = model;
  render(<NotificationsScreen />);
  return model;
}

describe('NotificationsScreen: the page', () => {
  it('shows the title and the rows under their day heading', () => {
    setup();
    expect(screen.getByRole('heading', { level: 1, name: 'Notifications' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: 'Today' })).toBeTruthy();
    expect(screen.getByText('Title a')).toBeTruthy();
    expect(screen.getByText('Title b')).toBeTruthy();
  });

  it('opens a notification when its row is tapped', () => {
    const model = setup();
    fireEvent.click(screen.getByRole('button', { name: /Title a/ }));
    expect(model.openRow).toHaveBeenCalledWith(entry('a'));
  });

  it('keeps the chips in view and wired up', () => {
    const model = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Unread' }));
    expect(model.setUnreadOnly).toHaveBeenCalledWith(true);
  });
});

describe('NotificationsScreen: Mark all read', () => {
  it('is offered while something is unread, and marks everything when pressed', () => {
    const model = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Mark all read' }));
    expect(model.markAllRead).toHaveBeenCalledTimes(1);
  });

  it('is not offered when everything is read', () => {
    setup({ hasUnread: false });
    expect(screen.queryByRole('button', { name: 'Mark all read' })).toBeNull();
  });

  it('is switched off while it is working', () => {
    setup({ markingAll: true });
    expect((screen.getByRole('button', { name: 'Mark all read' }) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe('NotificationsScreen: loading and errors', () => {
  it('shows a spinner while the inbox loads, with the chips still in view', () => {
    setup({ status: 'loading', rows: [], hasUnread: false });
    expect(screen.getByRole('status')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Unread' })).toBeTruthy();
  });

  it('shows "Couldn\'t load this" with a way to try again', () => {
    const model = setup({ status: 'error', rows: [], hasUnread: false });
    expect(screen.getByText("Couldn't load this")).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(model.retry).toHaveBeenCalledTimes(1);
  });
});

describe('NotificationsScreen: an empty list', () => {
  it('says there are no notifications yet', () => {
    setup({ rows: [], emptyState: 'empty', hasUnread: false });
    expect(screen.getByText('No notifications yet')).toBeTruthy();
  });

  it('says nothing matches, and clears the filters from there', () => {
    const model = setup({ rows: [], emptyState: 'no-match', filtersOn: true, hasUnread: false });
    expect(screen.getByText('Nothing matches this filter')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(model.clearFilters).toHaveBeenCalledTimes(1);
  });

  it('shows only a spinner while it is still looking for matches', () => {
    setup({ rows: [], emptyState: 'searching', filtersOn: true, hasUnread: false });
    expect(screen.getByRole('status')).toBeTruthy();
    expect(screen.queryByText('Nothing matches this filter')).toBeNull();
    expect(screen.queryByText('No notifications yet')).toBeNull();
  });

  it('says loading more failed, and tries again from there', () => {
    const model = setup({ rows: [], emptyState: 'load-failed', filtersOn: true, hasUnread: false, loadMoreFailed: true });
    expect(screen.getByText("Couldn't load more")).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(model.loadMore).toHaveBeenCalledTimes(1);
  });
});

describe('NotificationsScreen: the end of the list', () => {
  it('shows a spinner while the next page loads', () => {
    setup({ hasMore: true, loadingMore: true });
    expect(screen.getByRole('status')).toBeTruthy();
  });

  it('says loading more failed, below the rows, and tries again from there', () => {
    const model = setup({ hasMore: true, loadMoreFailed: true });
    expect(screen.getByText('Title a')).toBeTruthy();
    expect(screen.getByText("Couldn't load more")).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(model.loadMore).toHaveBeenCalledTimes(1);
  });

  it('asks for the next page when the end of the list comes into view', () => {
    const fire: Array<() => void> = [];
    class FakeObserver {
      constructor(callback: (entries: IntersectionObserverEntry[], observer: IntersectionObserver) => void) {
        fire.push(() => callback([{ isIntersecting: true } as IntersectionObserverEntry], this as unknown as IntersectionObserver));
      }
      observe(): void {}
      disconnect(): void {}
    }
    vi.stubGlobal('IntersectionObserver', FakeObserver);
    const model = setup({ hasMore: true });
    expect(fire).toHaveLength(1);
    fire[0]?.();
    expect(model.loadMore).toHaveBeenCalledTimes(1);
  });

  it('does not watch the end of the list when there is nothing more to load', () => {
    const created: number[] = [];
    class FakeObserver {
      constructor() {
        created.push(1);
      }
      observe(): void {}
      disconnect(): void {}
    }
    vi.stubGlobal('IntersectionObserver', FakeObserver);
    setup({ hasMore: false });
    expect(created).toHaveLength(0);
  });
});
