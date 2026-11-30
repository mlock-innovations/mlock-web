import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { HistoryItem } from '@/lib/money-flow/history/types';
import { useHistoryFilters } from '@/lib/money-flow/history/use-history-filters';

function wallet(id: string, type: string, sortTime: number, referenceType: string | null = null): HistoryItem {
  return {
    source: 'wallet',
    sortTime,
    data: { id, type, amountPaise: 5000, balanceAfterPaise: 5000, description: null, referenceType, createdAt: new Date(sortTime).toISOString() },
  };
}

function razorpay(id: string, sortTime: number): HistoryItem {
  return {
    source: 'razorpay',
    sortTime,
    data: { id, bookingId: 'b1', amountPaise: 1500, status: 'captured', paymentMethod: 'upi', razorpayPaymentId: null, capturedAt: null, createdAt: new Date(sortTime).toISOString() },
  };
}

function charge(id: string, sortTime: number): HistoryItem {
  return {
    source: 'charge',
    sortTime,
    data: { id, amountPaise: 3000, paymentMethod: 'razorpay', razorpayPaymentId: 'pay_1', createdAt: new Date(sortTime).toISOString(), invoiceNumber: 'INV-1', reason: 'overtime_shortfall' },
  };
}

const DAY = 24 * 60 * 60 * 1000;
const BASE = Date.UTC(2026, 9, 1);

const ALL_ITEMS: HistoryItem[] = [
  wallet('topup', 'credit_topup', BASE + 5 * DAY),
  wallet('booking', 'debit_booking', BASE + 4 * DAY),
  razorpay('card', BASE + 3 * DAY),
  charge('due', BASE + 2 * DAY),
  wallet('refund', 'credit_refund', BASE + 1 * DAY),
];

const loadMore = vi.fn();

interface Source {
  items: readonly HistoryItem[];
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  loadMoreFailed: boolean;
}

function source(overrides: Partial<Source> = {}): Source {
  return { items: ALL_ITEMS, hasNextPage: false, isFetchingNextPage: false, loadMoreFailed: false, ...overrides };
}

function renderFilters(initial: Source) {
  return renderHook((props: Source) => useHistoryFilters({ ...props, loadMore }), { initialProps: initial });
}

function itemKeys(rows: ReadonlyArray<{ kind: string; item?: HistoryItem }>): string[] {
  const keys: string[] = [];
  for (const row of rows) {
    if (row.kind === 'item' && row.item !== undefined) keys.push(row.item.data.id);
  }
  return keys;
}

beforeEach(() => {
  loadMore.mockReset();
});

describe('useHistoryFilters: what is shown', () => {
  it('shows everything, under day headings, when no filter is set', () => {
    const { result } = renderFilters(source());
    expect(result.current.active).toBe(false);
    expect(itemKeys(result.current.rows)).toEqual(['topup', 'booking', 'card', 'due', 'refund']);
    expect(result.current.rows[0]?.kind).toBe('header');
    expect(result.current.matchCount).toBe(5);
  });

  it('keeps only money that came in with "Money in"', () => {
    const { result } = renderFilters(source());
    act(() => result.current.setFlow('in'));
    expect(itemKeys(result.current.rows)).toEqual(['topup', 'refund']);
    expect(result.current.active).toBe(true);
  });

  it('keeps only money that went out with "Money out"', () => {
    const { result } = renderFilters(source());
    act(() => result.current.setFlow('out'));
    expect(itemKeys(result.current.rows)).toEqual(['booking', 'card', 'due']);
  });

  it('keeps booking payments from the wallet and from card or UPI under "Booking payments"', () => {
    const { result } = renderFilters(source());
    act(() => result.current.setType('booking'));
    expect(itemKeys(result.current.rows)).toEqual(['booking', 'card']);
  });

  it('combines the money direction and the type', () => {
    const { result } = renderFilters(source());
    act(() => {
      result.current.setFlow('in');
      result.current.setType('topups');
    });
    expect(itemKeys(result.current.rows)).toEqual(['topup']);
  });

  it('says nothing matches when filters hide everything that exists', () => {
    const { result } = renderFilters(source());
    act(() => {
      result.current.setFlow('in');
      result.current.setType('booking');
    });
    expect(result.current.rows).toHaveLength(0);
    expect(result.current.noMatch).toBe(true);
  });

  it('does not say "nothing matches" when there is simply no history', () => {
    const { result } = renderFilters(source({ items: [] }));
    expect(result.current.noMatch).toBe(false);
  });

  it('clears both choices', () => {
    const { result } = renderFilters(source());
    act(() => {
      result.current.setFlow('out');
      result.current.setType('charges');
    });
    act(() => result.current.clear());
    expect(result.current.flow).toBe('all');
    expect(result.current.type).toBe('all');
    expect(result.current.active).toBe(false);
    expect(result.current.matchCount).toBe(5);
  });
});

describe('useHistoryFilters: loading older pages for a filter', () => {
  it('asks for the next page when a filter leaves too few rows and there is more', () => {
    const { result } = renderFilters(source({ hasNextPage: true }));
    expect(loadMore).not.toHaveBeenCalled();
    act(() => result.current.setFlow('in'));
    expect(loadMore).toHaveBeenCalledTimes(1);
  });

  it('does not ask for more when no filter is set', () => {
    renderFilters(source({ hasNextPage: true }));
    expect(loadMore).not.toHaveBeenCalled();
  });

  it('does not ask again while a page is already loading', () => {
    const { result } = renderFilters(source({ hasNextPage: true, isFetchingNextPage: true }));
    act(() => result.current.setFlow('in'));
    expect(loadMore).not.toHaveBeenCalled();
  });

  it('does not keep asking after a page failed, so a failing request is never repeated in a loop', () => {
    const { result, rerender } = renderFilters(source({ hasNextPage: true, loadMoreFailed: true }));
    act(() => result.current.setFlow('in'));
    rerender(source({ hasNextPage: true, loadMoreFailed: true, isFetchingNextPage: false }));
    expect(loadMore).not.toHaveBeenCalled();
  });

  it('does not ask for more once enough rows are visible', () => {
    const many: HistoryItem[] = Array.from({ length: 9 }, (_, index) => wallet(`in-${index}`, 'credit_topup', BASE + index * DAY));
    const { result } = renderFilters(source({ items: many, hasNextPage: true }));
    act(() => result.current.setFlow('in'));
    expect(loadMore).not.toHaveBeenCalled();
  });

  it('asks again after a page arrives and the filter still shows too few rows', () => {
    const { result, rerender } = renderFilters(source({ hasNextPage: true }));
    act(() => result.current.setFlow('in'));
    rerender(source({ hasNextPage: true, isFetchingNextPage: true }));
    rerender(source({ hasNextPage: true, isFetchingNextPage: false }));
    expect(loadMore).toHaveBeenCalledTimes(2);
  });
});
