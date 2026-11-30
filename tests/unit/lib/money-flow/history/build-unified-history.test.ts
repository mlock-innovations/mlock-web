import { describe, expect, it } from 'vitest';
import { buildUnifiedHistory } from '@/lib/money-flow/history/build-unified-history';
import type { Due, DuesHistory } from '@/lib/money-flow/dues/types';
import { chargePay, razorpayPay, walletTx } from './fixtures';

const due = (overrides: Partial<Due> = {}): Due => ({
  id: 'd1',
  bookingId: 'b1',
  invoiceNumber: 'INV-9',
  totalDuePaise: 2000,
  amountPaidPaise: 2000,
  reason: 'overtime_shortfall',
  status: 'cleared',
  createdAt: '2026-11-01T08:00:00.000Z',
  clearedAt: '2026-11-01T09:00:00.000Z',
  payments: [],
  ...overrides,
});

const history = (dues: Due[]): DuesHistory => ({ dues, pendingTotalPaise: 0, walletCharges: [] });

describe('buildUnifiedHistory', () => {
  it('is empty when there is nothing', () => {
    expect(buildUnifiedHistory({ walletTransactions: [], razorpayPayments: [], duesHistory: null })).toEqual([]);
  });

  it('puts all three kinds in one list, newest first', () => {
    const items = buildUnifiedHistory({
      walletTransactions: [walletTx({ id: 'w-old', createdAt: '2026-11-01T10:00:00.000Z' })],
      razorpayPayments: [razorpayPay({ id: 'r-new', createdAt: '2026-11-03T10:00:00.000Z' })],
      duesHistory: history([
        due({
          payments: [
            {
              id: 'p-mid',
              amountPaise: 2000,
              paymentMethod: 'razorpay',
              razorpayPaymentId: 'pay_9',
              createdAt: '2026-11-02T10:00:00.000Z',
            },
          ],
        }),
      ]),
    });
    expect(items.map((item) => [item.source, item.data.id])).toEqual([
      ['razorpay', 'r-new'],
      ['charge', 'p-mid'],
      ['wallet', 'w-old'],
    ]);
  });

  it('gives each item the time it is sorted by', () => {
    const [item] = buildUnifiedHistory({
      walletTransactions: [walletTx({ createdAt: '2026-11-02T10:00:00.000Z' })],
      razorpayPayments: [],
      duesHistory: null,
    });
    expect(item?.sortTime).toBe(new Date('2026-11-02T10:00:00.000Z').getTime());
  });

  it('adds only charges paid by card or UPI, because wallet-paid ones are already in the ledger', () => {
    const items = buildUnifiedHistory({
      walletTransactions: [],
      razorpayPayments: [],
      duesHistory: history([
        due({
          payments: [
            { id: 'pw', amountPaise: 500, paymentMethod: 'wallet', razorpayPaymentId: null, createdAt: '2026-11-02T10:00:00.000Z' },
            { id: 'pr', amountPaise: 1500, paymentMethod: 'razorpay', razorpayPaymentId: 'pay_1', createdAt: '2026-11-02T11:00:00.000Z' },
            { id: 'po', amountPaise: 100, paymentMethod: 'other', razorpayPaymentId: null, createdAt: '2026-11-02T12:00:00.000Z' },
          ],
        }),
      ]),
    });
    expect(items.map((item) => item.data.id)).toEqual(['pr']);
  });

  it('carries the charge details onto each charge payment', () => {
    const [item] = buildUnifiedHistory({
      walletTransactions: [],
      razorpayPayments: [],
      duesHistory: history([
        due({
          payments: [
            { id: 'pr', amountPaise: 1500, paymentMethod: 'razorpay', razorpayPaymentId: 'pay_1', createdAt: '2026-11-02T11:00:00.000Z' },
          ],
        }),
      ]),
    });
    expect(item).toEqual({
      source: 'charge',
      data: chargePay({
        id: 'pr',
        amountPaise: 1500,
        razorpayPaymentId: 'pay_1',
        createdAt: '2026-11-02T11:00:00.000Z',
        invoiceNumber: 'INV-9',
        reason: 'overtime_shortfall',
      }),
      sortTime: new Date('2026-11-02T11:00:00.000Z').getTime(),
    });
  });

  it('keeps items with an unreadable time, as the oldest, instead of breaking the sort', () => {
    const items = buildUnifiedHistory({
      walletTransactions: [walletTx({ id: 'bad', createdAt: 'not a date' }), walletTx({ id: 'good', createdAt: '2026-11-02T10:00:00.000Z' })],
      razorpayPayments: [],
      duesHistory: null,
    });
    expect(items.map((item) => item.data.id)).toEqual(['good', 'bad']);
    expect(items[1]?.sortTime).toBe(0);
  });

  it('keeps the same order for items with the same time', () => {
    const t = '2026-11-02T10:00:00.000Z';
    const items = buildUnifiedHistory({
      walletTransactions: [walletTx({ id: 'a', createdAt: t }), walletTx({ id: 'b', createdAt: t })],
      razorpayPayments: [],
      duesHistory: null,
    });
    expect(items.map((item) => item.data.id)).toEqual(['a', 'b']);
  });
});
