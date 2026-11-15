import type { WalletBalance } from '../wallet/types';
import type { Due } from './types';

/** What is still owed on a charge. Never negative. */
export function dueRemainingPaise(due: Pick<Due, 'totalDuePaise' | 'amountPaidPaise'>): number {
  return Math.max(0, due.totalDuePaise - due.amountPaidPaise);
}

/** Pending charges (must be paid) apart from cleared and waived ones (history), in the order given. */
export function splitDues(dues: readonly Due[]): { pending: Due[]; history: Due[] } {
  return {
    pending: dues.filter((due) => due.status === 'pending'),
    history: dues.filter((due) => due.status !== 'pending'),
  };
}

export type WalletPayState =
  | { readonly kind: 'unknown' }
  | { readonly kind: 'locked' }
  | { readonly kind: 'covers' }
  | { readonly kind: 'short'; readonly balancePaise: number };

/**
 * Whether the wallet can pay a charge, so the screen can enable the wallet button or say why not.
 * "Unknown" (the wallet has not loaded) is not the same as "short".
 */
export function walletPayState(input: {
  readonly remainingPaise: number;
  readonly wallet: WalletBalance | null;
}): WalletPayState {
  const { remainingPaise, wallet } = input;
  if (wallet === null) return { kind: 'unknown' };
  if (wallet.isLocked) return { kind: 'locked' };
  if (wallet.balancePaise >= remainingPaise) return { kind: 'covers' };
  return { kind: 'short', balancePaise: wallet.balancePaise };
}
