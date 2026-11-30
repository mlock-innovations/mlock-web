import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { DayText } from '@/lib/dates/day-label';
import type { HistoryItem } from '@/lib/money-flow/history/types';
import { useHistoryFilters } from '@/lib/money-flow/history/use-history-filters';

const HINDI: DayText = {
  today: 'आज',
  yesterday: 'कल',
  lastWeek: 'पिछला सप्ताह',
  earlierThisMonth: 'इस महीने पहले',
  lastMonth: 'पिछला महीना',
  earlier: 'पहले',
  locale: 'hi-IN',
};

function wallet(id: string, sortTime: number): HistoryItem {
  return {
    source: 'wallet',
    sortTime,
    data: {
      id,
      type: 'credit_topup',
      amountPaise: 5000,
      balanceAfterPaise: 5000,
      description: null,
      referenceType: null,
      createdAt: new Date(sortTime).toISOString(),
    },
  };
}

// Local time, so the test behaves the same in every time zone and on every date it is run.
const NOW = new Date();
const YESTERDAY_NOON = new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate() - 1, 12, 0, 0).getTime();
const ITEMS = [wallet('a', NOW.getTime()), wallet('b', YESTERDAY_NOON)];

function headings(dayText?: DayText): string[] {
  const { result } = renderHook(() =>
    useHistoryFilters(
      { items: ITEMS, hasNextPage: false, isFetchingNextPage: false, loadMoreFailed: false, loadMore: vi.fn() },
      dayText,
    ),
  );
  return result.current.rows.flatMap((row) => (row.kind === 'header' ? [row.label] : []));
}

describe('useHistoryFilters: day headings', () => {
  it('writes them with the words it is given', () => {
    expect(headings(HINDI)).toEqual(['आज', 'कल']);
  });

  it('keeps writing them in English when no words are given', () => {
    expect(headings()).toEqual(['Today', 'Yesterday']);
  });
});
