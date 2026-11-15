import { describe, expect, it } from 'vitest';
import {
  FLOW_FILTERS,
  MIN_VISIBLE_ROWS,
  TX_FILTERS,
  applyHistoryFilters,
  areFiltersActive,
  isMoneyIn,
  itemCategory,
  shouldLoadMoreForFilters,
} from '@/lib/money-flow/history/categories';
import { chargeItem, razorpayItem, walletItem } from './fixtures';

describe('TX_FILTERS', () => {
  it('lists the same choices, in the same order, as the phone app, with a dictionary key for each', () => {
    expect(TX_FILTERS.map((filter) => [filter.key, filter.labelKey])).toEqual([
      ['all', 'wallet.filter.type.all'],
      ['topups', 'wallet.filter.type.topups'],
      ['booking', 'wallet.filter.type.booking'],
      ['charges', 'wallet.filter.type.charges'],
      ['refunds', 'wallet.filter.type.refunds'],
      ['adjustments', 'wallet.filter.type.adjustments'],
    ]);
  });

  it('gives each choice the same picture as the phone app', () => {
    expect(TX_FILTERS.map((filter) => [filter.key, filter.iconKey])).toEqual([
      ['all', 'apps'],
      ['topups', 'add'],
      ['booking', 'booking'],
      ['charges', 'charge'],
      ['refunds', 'refund'],
      ['adjustments', 'admin-debit'],
    ]);
  });
});

describe('FLOW_FILTERS', () => {
  it('lists All, Money in and Money out, in that order, with a dictionary key for each', () => {
    expect(FLOW_FILTERS.map((filter) => [filter.key, filter.labelKey])).toEqual([
      ['all', 'wallet.filter.flow.all'],
      ['in', 'wallet.filter.flow.in'],
      ['out', 'wallet.filter.flow.out'],
    ]);
  });
});

describe('itemCategory', () => {
  it.each([
    ['credit_topup', 'topups'],
    ['debit_booking', 'booking'],
    ['debit_booking_due', 'charges'],
    ['credit_refund', 'refunds'],
    ['credit_cashback', 'refunds'],
    ['credit_admin', 'adjustments'],
    ['debit_admin', 'adjustments'],
  ])('a wallet line of type %s is %s', (type, category) => {
    expect(itemCategory(walletItem({ type }))).toBe(category);
  });

  it('is nothing for a wallet line of a kind it does not know', () => {
    expect(itemCategory(walletItem({ type: 'brand_new' }))).toBeNull();
  });

  it('puts card and UPI bookings under booking payments, and card charges under outstanding charges', () => {
    expect(itemCategory(razorpayItem())).toBe('booking');
    expect(itemCategory(chargeItem())).toBe('charges');
  });
});

describe('isMoneyIn', () => {
  it.each(['credit_topup', 'credit_refund', 'credit_cashback', 'credit_admin'])('%s is money in', (type) => {
    expect(isMoneyIn(walletItem({ type }))).toBe(true);
  });
  it.each(['debit_booking', 'debit_admin', 'debit_booking_due'])('%s is money out', (type) => {
    expect(isMoneyIn(walletItem({ type }))).toBe(false);
  });
  it('card payments and card charges are never money in', () => {
    expect(isMoneyIn(razorpayItem())).toBe(false);
    expect(isMoneyIn(chargeItem())).toBe(false);
  });
});

describe('applyHistoryFilters', () => {
  const items = [
    walletItem({ id: 'topup', type: 'credit_topup' }),
    walletItem({ id: 'booking', type: 'debit_booking' }),
    walletItem({ id: 'refund', type: 'credit_refund' }),
    walletItem({ id: 'mystery', type: 'brand_new' }),
    razorpayItem({ id: 'card' }),
    chargeItem({ id: 'charge' }),
  ];
  const ids = (list: ReturnType<typeof applyHistoryFilters>) => list.map((item) => item.data.id);

  it('keeps everything when nothing is chosen, even kinds it does not know', () => {
    expect(ids(applyHistoryFilters(items, { flow: 'all', type: 'all' }))).toEqual([
      'topup', 'booking', 'refund', 'mystery', 'card', 'charge',
    ]);
  });

  it('keeps only money in', () => {
    expect(ids(applyHistoryFilters(items, { flow: 'in', type: 'all' }))).toEqual(['topup', 'refund']);
  });

  it('keeps only money out', () => {
    expect(ids(applyHistoryFilters(items, { flow: 'out', type: 'all' }))).toEqual(['booking', 'mystery', 'card', 'charge']);
  });

  it('keeps only one type', () => {
    expect(ids(applyHistoryFilters(items, { flow: 'all', type: 'booking' }))).toEqual(['booking', 'card']);
    expect(ids(applyHistoryFilters(items, { flow: 'all', type: 'charges' }))).toEqual(['charge']);
  });

  it('needs both choices to match', () => {
    expect(ids(applyHistoryFilters(items, { flow: 'in', type: 'refunds' }))).toEqual(['refund']);
    expect(ids(applyHistoryFilters(items, { flow: 'out', type: 'topups' }))).toEqual([]);
  });
});

describe('areFiltersActive', () => {
  it('is false for the defaults and true when either choice is changed', () => {
    expect(areFiltersActive({ flow: 'all', type: 'all' })).toBe(false);
    expect(areFiltersActive({ flow: 'in', type: 'all' })).toBe(true);
    expect(areFiltersActive({ flow: 'all', type: 'topups' })).toBe(true);
  });
});

describe('shouldLoadMoreForFilters', () => {
  const base = { filtersActive: true, visibleCount: 3, hasNextPage: true, isFetchingNextPage: false };

  it('keeps the minimum at 8 rows, like the phone app', () => {
    expect(MIN_VISIBLE_ROWS).toBe(8);
  });

  it('loads the next page when a filter shows too few rows', () => {
    expect(shouldLoadMoreForFilters(base)).toBe(true);
  });

  it.each([
    ['no filter is active', { filtersActive: false }],
    ['enough rows are visible', { visibleCount: 8 }],
    ['there is no older page', { hasNextPage: false }],
    ['a page is already loading', { isFetchingNextPage: true }],
  ])('does not load when %s', (_label, change) => {
    expect(shouldLoadMoreForFilters({ ...base, ...change })).toBe(false);
  });
});
