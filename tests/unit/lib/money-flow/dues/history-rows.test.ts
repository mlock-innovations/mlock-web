import { describe, expect, it } from 'vitest';
import { buildDuesHistoryRows } from '@/lib/money-flow/dues/history-rows';
import type { Due, WalletCharge } from '@/lib/money-flow/dues/types';

// Local-time dates, so the tests behave the same in every time zone.
const NOW = new Date(2026, 10, 5, 15, 0);
const iso = (day: number, hour: number): string => new Date(2026, 10, day, hour, 0).toISOString();

function due(overrides: Partial<Due> = {}): Due {
  return {
    id: 'd1',
    bookingId: 'b1',
    invoiceNumber: 'INV-1',
    totalDuePaise: 3000,
    amountPaidPaise: 3000,
    reason: 'overtime_shortfall',
    status: 'cleared',
    createdAt: iso(5, 10),
    clearedAt: iso(5, 11),
    payments: [],
    ...overrides,
  };
}

function walletCharge(overrides: Partial<WalletCharge> = {}): WalletCharge {
  return {
    id: 'w1',
    bookingId: 'b2',
    invoiceNumber: 'INV-2',
    amountPaise: 500,
    referenceType: 'door_open',
    createdAt: iso(5, 9),
    ...overrides,
  };
}

describe('buildDuesHistoryRows', () => {
  it('gives no rows when there is nothing to show', () => {
    expect(buildDuesHistoryRows({ dues: [], walletCharges: [], now: NOW })).toEqual([]);
  });

  it('leaves pending charges out, because they are shown above as things to pay', () => {
    const rows = buildDuesHistoryRows({
      dues: [due({ id: 'pending-one', status: 'pending', clearedAt: null }), due({ id: 'paid-one' })],
      walletCharges: [],
      now: NOW,
    });
    const ids = rows.filter((row) => row.kind === 'due').map((row) => row.due.id);
    expect(ids).toEqual(['paid-one']);
  });

  it('lists cleared, waived and wallet-paid charges together, newest first', () => {
    const rows = buildDuesHistoryRows({
      dues: [
        due({ id: 'old', createdAt: iso(5, 8) }),
        due({ id: 'newest', status: 'waived', createdAt: iso(5, 14) }),
      ],
      walletCharges: [walletCharge({ id: 'middle', createdAt: iso(5, 11) })],
      now: NOW,
    });
    const order = rows.flatMap((row) => (row.kind === 'due' ? [row.due.id] : row.kind === 'wallet' ? [row.charge.id] : []));
    expect(order).toEqual(['newest', 'middle', 'old']);
  });

  it('puts one heading above each run of charges from the same day', () => {
    const rows = buildDuesHistoryRows({
      dues: [due({ id: 'a', createdAt: iso(5, 12) }), due({ id: 'b', createdAt: iso(5, 9) }), due({ id: 'c', createdAt: iso(4, 18) })],
      walletCharges: [],
      now: NOW,
    });
    expect(rows.map((row) => (row.kind === 'header' ? `H:${row.label}` : row.kind === 'due' ? row.due.id : 'wallet'))).toEqual([
      'H:Today',
      'a',
      'b',
      'H:Yesterday',
      'c',
    ]);
  });

  it('shows a wallet-paid charge with its own row kind', () => {
    const rows = buildDuesHistoryRows({ dues: [], walletCharges: [walletCharge()], now: NOW });
    expect(rows.map((row) => row.kind)).toEqual(['header', 'wallet']);
  });

  it('puts a charge with an unreadable date last, under "Earlier"', () => {
    const rows = buildDuesHistoryRows({
      dues: [due({ id: 'broken', createdAt: 'not-a-date' }), due({ id: 'fine', createdAt: iso(5, 10) })],
      walletCharges: [],
      now: NOW,
    });
    const labels = rows.filter((row) => row.kind === 'header').map((row) => row.label);
    const ids = rows.filter((row) => row.kind === 'due').map((row) => row.due.id);
    expect(ids).toEqual(['fine', 'broken']);
    expect(labels).toEqual(['Today', 'Earlier']);
  });

  it('gives every row its own key, even when a charge and a wallet charge share an id', () => {
    const rows = buildDuesHistoryRows({
      dues: [due({ id: 'same' })],
      walletCharges: [walletCharge({ id: 'same' })],
      now: NOW,
    });
    const keys = rows.map((row) => row.key);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
