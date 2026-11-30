import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { parseTransactionsPage } from '@/lib/money-flow/history/parse-transactions-page';
import { rawPage, rawTx } from './fixtures';

const body = (txs?: unknown[], extra?: Record<string, unknown>) => rawPage(txs, extra).data;

describe('parseTransactionsPage', () => {
  it('reads a page', () => {
    expect(parseTransactionsPage(body([rawTx()], { total: 57, page: 2, limit: 20 }))).toEqual({
      transactions: [
        {
          id: 't1',
          type: 'credit_topup',
          amountPaise: 10000,
          balanceAfterPaise: 15000,
          description: 'Wallet top-up',
          referenceType: null,
          createdAt: '2026-11-02T10:00:00.000Z',
        },
      ],
      total: 57,
      page: 2,
      limit: 20,
    });
  });

  it('reads an empty page of an empty ledger', () => {
    expect(parseTransactionsPage(body([], { total: 0 })).transactions).toEqual([]);
  });

  it('keeps a reference type and treats a missing description as none', () => {
    const tx = parseTransactionsPage(body([rawTx({ reference_type: 'overtime', description: undefined })])).transactions[0];
    expect(tx).toMatchObject({ referenceType: 'overtime', description: null });
  });

  it('keeps a kind of transaction it has never seen', () => {
    expect(parseTransactionsPage(body([rawTx({ type: 'brand_new' })])).transactions[0]?.type).toBe('brand_new');
  });

  it.each([
    ['nothing', null],
    ['no list', { total: 0, page: 1, limit: 20 }],
    ['a total that is text', { transactions: [], total: '5', page: 1, limit: 20 }],
    ['no total', { transactions: [], page: 1, limit: 20 }],
    ['a page of 0', { transactions: [], total: 0, page: 0, limit: 20 }],
    ['a limit of 0', { transactions: [], total: 0, page: 1, limit: 0 }],
    ['a line with no id', { transactions: [rawTx({ id: undefined })], total: 1, page: 1, limit: 20 }],
    ['a line with an amount as text', { transactions: [rawTx({ amount_paise: '100' })], total: 1, page: 1, limit: 20 }],
    ['a line with a negative balance', { transactions: [rawTx({ balance_after_paise: -1 })], total: 1, page: 1, limit: 20 }],
    ['a line with no date', { transactions: [rawTx({ created_at: undefined })], total: 1, page: 1, limit: 20 }],
    ['a line that is not an object', { transactions: [5], total: 1, page: 1, limit: 20 }],
  ])('refuses %s, so a wrong balance is never shown', (_label, data) => {
    expect(() => parseTransactionsPage(data)).toThrow(ApiError);
  });
});
