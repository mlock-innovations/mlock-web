import { describe, expect, it } from 'vitest';
import { dueRemainingPaise, splitDues, walletPayState } from '@/lib/money-flow/dues/pay-options';
import type { Due } from '@/lib/money-flow/dues/types';

const due = (overrides: Partial<Due> = {}): Due => ({
  id: 'd1',
  bookingId: 'b1',
  invoiceNumber: 'INV-1',
  totalDuePaise: 3000,
  amountPaidPaise: 1000,
  reason: 'Overtime',
  status: 'pending',
  createdAt: '2026-11-02T10:00:00Z',
  clearedAt: null,
  payments: [],
  ...overrides,
});

const wallet = (balancePaise: number, isLocked = false) => ({ balancePaise, isLocked, updatedAt: null });

describe('dueRemainingPaise', () => {
  it('is what is still owed', () => {
    expect(dueRemainingPaise(due())).toBe(2000);
  });
  it('is zero, never negative', () => {
    expect(dueRemainingPaise(due({ totalDuePaise: 1000, amountPaidPaise: 1500 }))).toBe(0);
  });
});

describe('splitDues', () => {
  it('puts pending charges apart from cleared and waived ones, keeping the order', () => {
    const list = [
      due({ id: 'a', status: 'pending' }),
      due({ id: 'b', status: 'cleared' }),
      due({ id: 'c', status: 'waived' }),
      due({ id: 'd', status: 'pending' }),
    ];
    const { pending, history } = splitDues(list);
    expect(pending.map((d) => d.id)).toEqual(['a', 'd']);
    expect(history.map((d) => d.id)).toEqual(['b', 'c']);
  });
});

describe('walletPayState', () => {
  it('is unknown while the wallet has not loaded', () => {
    expect(walletPayState({ remainingPaise: 2000, wallet: null })).toEqual({ kind: 'unknown' });
  });
  it('is locked for a locked wallet, even with enough money', () => {
    expect(walletPayState({ remainingPaise: 2000, wallet: wallet(9000, true) })).toEqual({ kind: 'locked' });
  });
  it('covers the charge when the balance is enough', () => {
    expect(walletPayState({ remainingPaise: 2000, wallet: wallet(2000) })).toEqual({ kind: 'covers' });
  });
  it('is short, with the balance, when the balance is not enough', () => {
    expect(walletPayState({ remainingPaise: 2000, wallet: wallet(1999) })).toEqual({ kind: 'short', balancePaise: 1999 });
  });
});
