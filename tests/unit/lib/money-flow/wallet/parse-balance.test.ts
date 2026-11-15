import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { parseWalletBalance } from '@/lib/money-flow/wallet/parse-balance';

describe('parseWalletBalance', () => {
  it('reads a good answer', () => {
    expect(parseWalletBalance({ balance_paise: 15000, is_locked: false, updated_at: '2026-11-02T10:00:00Z' })).toEqual({
      balancePaise: 15000,
      isLocked: false,
      updatedAt: '2026-11-02T10:00:00Z',
    });
  });

  it('reads a locked wallet', () => {
    expect(parseWalletBalance({ balance_paise: 0, is_locked: true }).isLocked).toBe(true);
  });

  it('treats a missing lock flag as not locked, and a missing time as none', () => {
    expect(parseWalletBalance({ balance_paise: 100 })).toEqual({ balancePaise: 100, isLocked: false, updatedAt: null });
  });

  it.each([
    ['nothing', null],
    ['an empty object', {}],
    ['a balance as text', { balance_paise: '100' }],
    ['a balance with a fraction', { balance_paise: 10.5 }],
    ['a negative balance', { balance_paise: -5 }],
  ])('refuses %s', (_label, data) => {
    expect(() => parseWalletBalance(data)).toThrow(ApiError);
  });
});
