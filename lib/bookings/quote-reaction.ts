import type { OvertimeQuoteOutcome } from '@/lib/money-flow/overtime/fetch-overtime-quote';

/** What the Pay Overtime sheet does with a fresh answer about the amount owed. */
export type OvertimeQuoteReaction =
  | { readonly kind: 'keep' }
  | { readonly kind: 'update'; readonly amountPaise: number }
  | { readonly kind: 'close' };

/**
 * The sheet must never keep showing an amount the server no longer agrees with. A different amount replaces the
 * one on screen; 0 means nothing is owed any more (paid somewhere else, or checkout already started), so the
 * sheet closes; and when the server could not be asked, the last amount stays (the payment itself is still
 * protected, because the amount shown is sent along and the server refuses it if it has moved).
 */
export function overtimeQuoteReaction(shownAmountPaise: number, outcome: OvertimeQuoteOutcome): OvertimeQuoteReaction {
  if (outcome.kind === 'unavailable') return { kind: 'keep' };
  if (outcome.amountPaise === 0) return { kind: 'close' };
  if (outcome.amountPaise === shownAmountPaise) return { kind: 'keep' };
  return { kind: 'update', amountPaise: outcome.amountPaise };
}
