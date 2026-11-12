import { describe, expect, it } from 'vitest';
import {
  MIN_VISIBLE_ROWS,
  NOTIFICATION_TYPE_FILTERS,
  NO_FILTER,
  filterNotifications,
  filtersActive,
  shouldLoadMoreForFilter,
} from '@/lib/notifications/filters';
import type { AppNotification } from '@/lib/notifications/types';

function item(id: string, referenceType: string | null, readAt: string | null = null): AppNotification {
  return { id, title: `t-${id}`, body: '', referenceType, readAt, createdAt: '2026-11-05T10:00:00Z' };
}

const ALL = [
  item('booking-1', 'booking'),
  item('topup-1', 'wallet_topup'),
  item('refund-1', 'refund', '2026-11-05T11:00:00Z'),
  item('due-1', 'booking_due'),
  item('plain-1', null),
  item('other-1', 'something_new'),
];

const ids = (list: readonly AppNotification[]) => list.map((entry) => entry.id);

describe('NOTIFICATION_TYPE_FILTERS', () => {
  it('lists All types first, then bookings, wallet and refunds, and outstanding charges', () => {
    expect(NOTIFICATION_TYPE_FILTERS.map((option) => option.key)).toEqual(['all', 'booking', 'wallet', 'charges']);
  });

  it('names each option by a dictionary key', () => {
    expect(NOTIFICATION_TYPE_FILTERS.map((option) => option.labelKey)).toEqual([
      'notifications.filter.all',
      'notifications.filter.booking',
      'notifications.filter.wallet',
      'notifications.filter.charges',
    ]);
  });
});

describe('filterNotifications', () => {
  it('shows everything, including notifications of an unknown or missing type, with no filter', () => {
    expect(ids(filterNotifications(ALL, NO_FILTER))).toEqual(ids(ALL));
  });

  it('shows only booking notifications for Bookings', () => {
    expect(ids(filterNotifications(ALL, { unreadOnly: false, type: 'booking' }))).toEqual(['booking-1']);
  });

  it('shows top-ups and refunds for Wallet & refunds', () => {
    expect(ids(filterNotifications(ALL, { unreadOnly: false, type: 'wallet' }))).toEqual(['topup-1', 'refund-1']);
  });

  it('shows only charge notifications for Outstanding charges', () => {
    expect(ids(filterNotifications(ALL, { unreadOnly: false, type: 'charges' }))).toEqual(['due-1']);
  });

  it('leaves out already-read notifications when only unread are wanted', () => {
    expect(ids(filterNotifications(ALL, { unreadOnly: true, type: 'all' }))).not.toContain('refund-1');
    expect(filterNotifications(ALL, { unreadOnly: true, type: 'all' })).toHaveLength(ALL.length - 1);
  });

  it('applies unread and type together', () => {
    expect(ids(filterNotifications(ALL, { unreadOnly: true, type: 'wallet' }))).toEqual(['topup-1']);
  });

  it('does not change the list it was given', () => {
    const copy = [...ALL];
    filterNotifications(ALL, { unreadOnly: true, type: 'wallet' });
    expect(ALL).toEqual(copy);
  });
});

describe('filtersActive', () => {
  it('is false with no filter, and true when either filter is on', () => {
    expect(filtersActive(NO_FILTER)).toBe(false);
    expect(filtersActive({ unreadOnly: true, type: 'all' })).toBe(true);
    expect(filtersActive({ unreadOnly: false, type: 'charges' })).toBe(true);
  });
});

describe('shouldLoadMoreForFilter', () => {
  const base = { filterOn: true, visibleCount: 2, hasNextPage: true, isFetchingNextPage: false };

  it('keeps loading while a filter shows few rows and there are more pages', () => {
    expect(shouldLoadMoreForFilter(base)).toBe(true);
    expect(shouldLoadMoreForFilter({ ...base, visibleCount: 0 })).toBe(true);
    expect(shouldLoadMoreForFilter({ ...base, visibleCount: MIN_VISIBLE_ROWS - 1 })).toBe(true);
  });

  it('stops once enough rows are showing', () => {
    expect(shouldLoadMoreForFilter({ ...base, visibleCount: MIN_VISIBLE_ROWS })).toBe(false);
  });

  it('does not load when no filter is on, there is no next page, or a page is already loading', () => {
    expect(shouldLoadMoreForFilter({ ...base, filterOn: false })).toBe(false);
    expect(shouldLoadMoreForFilter({ ...base, hasNextPage: false })).toBe(false);
    expect(shouldLoadMoreForFilter({ ...base, isFetchingNextPage: true })).toBe(false);
  });

  it('uses the same threshold as the phone app', () => {
    expect(MIN_VISIBLE_ROWS).toBe(8);
  });
});
