import { splitDues } from '@/lib/money-flow/dues/pay-options';
import type { DuesHistory } from '@/lib/money-flow/dues/types';
import type { WalletBalance } from '@/lib/money-flow/wallet/types';
import type { WalletHeroBalance, WalletHeroDues } from './WalletHero';

/**
 * What the hero shows for the balance. Once a balance has been read it stays, even if a later refresh fails,
 * so a flaky connection does not turn a good balance into an error. A first read that fails is "unavailable":
 * never Rs. 0, because showing zero for a balance we could not read would be a lie.
 */
export function heroBalance(input: { readonly data: WalletBalance | undefined; readonly isError: boolean }): WalletHeroBalance {
  if (input.data !== undefined) {
    return { status: 'ready', paise: input.data.balancePaise, locked: input.data.isLocked };
  }
  return input.isError ? { status: 'unavailable' } : { status: 'loading' };
}

const NOT_OWED: WalletHeroDues = { due: false, pendingTotalPaise: 0 };

/** What the hero shows about outstanding charges: owed only while at least one charge is still pending. */
export function heroDues(history: DuesHistory | undefined): WalletHeroDues {
  if (history === undefined) return NOT_OWED;
  if (splitDues(history.dues).pending.length === 0) return NOT_OWED;
  return { due: true, pendingTotalPaise: history.pendingTotalPaise };
}
