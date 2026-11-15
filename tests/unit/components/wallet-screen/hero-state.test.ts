import { describe, expect, it } from 'vitest';
import { heroBalance, heroDues } from '@/components/wallet-screen/hero-state';
import type { Due, DueStatus, DuesHistory } from '@/lib/money-flow/dues/types';
import type { WalletBalance } from '@/lib/money-flow/wallet/types';

const BALANCE: WalletBalance = { balancePaise: 15_000, isLocked: false, updatedAt: null };

function due(id: string, status: DueStatus): Due {
  return {
    id,
    bookingId: 'b1',
    invoiceNumber: `INV-${id}`,
    totalDuePaise: 3_000,
    amountPaidPaise: 0,
    reason: 'overtime_shortfall',
    status,
    createdAt: '2026-11-01T10:00:00Z',
    clearedAt: null,
    payments: [],
  };
}

function history(dues: Due[], pendingTotalPaise: number): DuesHistory {
  return { dues, pendingTotalPaise, walletCharges: [] };
}

describe('heroBalance', () => {
  it('is ready with the amount and the lock once the balance has been read', () => {
    expect(heroBalance({ data: BALANCE, isError: false })).toEqual({ status: 'ready', paise: 15_000, locked: false });
    expect(heroBalance({ data: { ...BALANCE, isLocked: true }, isError: false })).toEqual({
      status: 'ready',
      paise: 15_000,
      locked: true,
    });
  });

  it('is ready for a real balance of zero', () => {
    expect(heroBalance({ data: { ...BALANCE, balancePaise: 0 }, isError: false })).toEqual({
      status: 'ready',
      paise: 0,
      locked: false,
    });
  });

  it('is loading while nothing has arrived and nothing has failed', () => {
    expect(heroBalance({ data: undefined, isError: false })).toEqual({ status: 'loading' });
  });

  it('is unavailable, never zero, when the first read failed', () => {
    expect(heroBalance({ data: undefined, isError: true })).toEqual({ status: 'unavailable' });
  });

  it('keeps the last good balance when a later refresh fails', () => {
    expect(heroBalance({ data: BALANCE, isError: true })).toEqual({ status: 'ready', paise: 15_000, locked: false });
  });
});

describe('heroDues', () => {
  it('has nothing owed until the charges have loaded', () => {
    expect(heroDues(undefined)).toEqual({ due: false, pendingTotalPaise: 0 });
  });

  it('is owed, with the total the server worked out, while any charge is pending', () => {
    expect(heroDues(history([due('1', 'pending'), due('2', 'cleared')], 3_000))).toEqual({
      due: true,
      pendingTotalPaise: 3_000,
    });
  });

  it('is not owed when every charge is cleared or waived, whatever total came with it', () => {
    expect(heroDues(history([due('1', 'cleared'), due('2', 'waived')], 0))).toEqual({
      due: false,
      pendingTotalPaise: 0,
    });
    expect(heroDues(history([due('1', 'cleared')], 9_999))).toEqual({ due: false, pendingTotalPaise: 0 });
  });

  it('is not owed when there are no charges at all', () => {
    expect(heroDues(history([], 0))).toEqual({ due: false, pendingTotalPaise: 0 });
  });
});
