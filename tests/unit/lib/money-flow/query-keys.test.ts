import { describe, expect, it, vi } from 'vitest';
import { MONEY_QUERY_KEYS, refreshMoneyQueries } from '@/lib/money-flow/query-keys';

describe('MONEY_QUERY_KEYS', () => {
  it('uses the same cache names as the phone app, so screens share one copy of the data', () => {
    expect(MONEY_QUERY_KEYS).toEqual({
      walletBalance: ['wallet-balance'],
      walletTransactions: ['wallet-transactions'],
      razorpayPayments: ['razorpay-payments'],
      duesHistory: ['booking-dues-history'],
      dues: ['booking-dues'],
    });
  });
});

describe('refreshMoneyQueries', () => {
  it('refreshes the balance, the ledger, the card payments and both outstanding-charge lists', async () => {
    const invalidateQueries = vi.fn<(filters: { queryKey: readonly unknown[] }) => Promise<void>>(async () => undefined);
    await refreshMoneyQueries({ invalidateQueries });
    const keys = invalidateQueries.mock.calls.map((call) => call[0].queryKey);
    expect(keys).toEqual([
      ['wallet-balance'],
      ['wallet-transactions'],
      ['razorpay-payments'],
      ['booking-dues-history'],
      ['booking-dues'],
    ]);
  });
});
