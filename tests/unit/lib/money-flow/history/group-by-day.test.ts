import { describe, expect, it } from 'vitest';
import { groupByDay, historyItemKey } from '@/lib/money-flow/history/group-by-day';
import { chargeItem, razorpayItem, walletItem } from './fixtures';

const NOW = new Date(2026, 10, 2, 15, 0);
const at = (day: number, hour: number) => new Date(2026, 10, day, hour).toISOString();

describe('historyItemKey', () => {
  it('tells apart items from different sources that share an id', () => {
    expect(historyItemKey(walletItem({ id: 'x' }))).toBe('wallet-x');
    expect(historyItemKey(razorpayItem({ id: 'x' }))).toBe('razorpay-x');
    expect(historyItemKey(chargeItem({ id: 'x' }))).toBe('charge-x');
  });
});

describe('groupByDay', () => {
  it('is empty for no items', () => {
    expect(groupByDay([], NOW)).toEqual([]);
  });

  it('puts one heading above each run of items from the same day', () => {
    const rows = groupByDay(
      [
        walletItem({ id: 'a', createdAt: at(2, 14) }),
        walletItem({ id: 'b', createdAt: at(2, 9) }),
        walletItem({ id: 'c', createdAt: at(1, 20) }),
      ],
      NOW,
    );
    expect(rows.map((row) => (row.kind === 'header' ? `# ${row.label}` : row.key))).toEqual([
      '# Today',
      'wallet-a',
      'wallet-b',
      '# Yesterday',
      'wallet-c',
    ]);
  });

  it('gives every heading its own key', () => {
    const rows = groupByDay(
      [walletItem({ id: 'a', createdAt: at(2, 14) }), walletItem({ id: 'c', createdAt: at(1, 20) })],
      NOW,
    );
    const keys = rows.map((row) => row.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys[0]).toBe('h-0-Today');
  });

  it('keeps the item in its row', () => {
    const item = walletItem({ id: 'a', createdAt: at(2, 14) });
    const rows = groupByDay([item], NOW);
    expect(rows[1]).toEqual({ kind: 'item', key: 'wallet-a', item });
  });
});
