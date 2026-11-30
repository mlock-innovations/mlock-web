import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useNotificationsScreen } from '@/components/notifications-screen/useNotificationsScreen';
import type { DayText } from '@/lib/dates/day-label';
import type { AppNotification } from '@/lib/notifications/types';

const state = vi.hoisted(() => ({
  query: {} as Record<string, unknown>,
  actions: {} as Record<string, unknown>,
}));

vi.mock('@/lib/notifications/use-notifications', () => ({ useNotifications: () => state.query }));
vi.mock('@/lib/notifications/use-notification-actions', () => ({ useNotificationActions: () => state.actions }));
vi.mock('@/lib/useAuth', () => ({ useAuth: () => ({ token: 'tok', ready: true }) }));
vi.mock('@/lib/api', () => ({ api: { get: vi.fn(), post: vi.fn() } }));

const HINDI: DayText = {
  today: 'आज',
  yesterday: 'कल',
  lastWeek: 'पिछला सप्ताह',
  earlierThisMonth: 'इस महीने पहले',
  lastMonth: 'पिछला महीना',
  earlier: 'पहले',
  locale: 'hi-IN',
};

function entry(id: string, createdAt: string): AppNotification {
  return { id, title: `Title ${id}`, body: 'Body', referenceType: null, readAt: null, createdAt };
}

// Local time, so the test behaves the same in every time zone and on every date it is run.
const NOW = new Date();
const YESTERDAY_NOON = new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate() - 1, 12, 0, 0);

function headings(dayText?: DayText): string[] {
  state.query = {
    data: { pages: [{ items: [entry('a', NOW.toISOString()), entry('b', YESTERDAY_NOON.toISOString())], nextOffset: null }] },
    isError: false,
    refetch: vi.fn(),
    fetchNextPage: vi.fn(),
    hasNextPage: false,
    isFetchingNextPage: false,
    isFetchNextPageError: false,
  };
  state.actions = { markRead: vi.fn(), markAllRead: vi.fn(), markingAll: false };
  const { result } = renderHook(() => useNotificationsScreen(dayText));
  return result.current.rows.flatMap((row) => (row.kind === 'header' ? [row.label] : []));
}

describe('useNotificationsScreen: day headings', () => {
  it('writes them with the words it is given', () => {
    expect(headings(HINDI)).toEqual(['आज', 'कल']);
  });

  it('keeps writing them in English when no words are given', () => {
    expect(headings()).toEqual(['Today', 'Yesterday']);
  });
});
