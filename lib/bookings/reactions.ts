import type { PayOvertimeRazorpayOutcome } from '@/lib/money-flow/overtime/pay-overtime-razorpay';
import type { PayOvertimeWalletOutcome } from '@/lib/money-flow/overtime/pay-overtime-wallet';
import type { RequestCheckoutOutcome } from '@/lib/money-flow/overtime/request-checkout';
import type { RequestFailure } from '@/lib/money-flow/request-failure';

/** What the screen does after asking to check out. */
export type CheckoutReaction =
  | { readonly kind: 'refresh' }
  | { readonly kind: 'ask-overtime'; readonly amountPaise: number }
  | { readonly kind: 'error'; readonly detail: string | null; readonly connectionDropped: boolean; readonly refresh: boolean };

export function checkoutReaction(outcome: RequestCheckoutOutcome): CheckoutReaction {
  if (outcome.kind === 'started') return { kind: 'refresh' };
  if (outcome.kind === 'overtime-required') return { kind: 'ask-overtime', amountPaise: outcome.overtimeAmountPaise };
  const { failure } = outcome;
  // An unclear failure may mean checkout did start, so the screen looks at the booking again.
  return { kind: 'error', detail: failure.message, connectionDropped: failure.kind === 'connection-dropped', refresh: failure.outcomeUnknown };
}

/** The words the screen shows after paying overtime. The screen chooses the text; this says which one. */
export type OvertimeNotice = 'insufficient-balance' | 'not-confirmed' | 'failed' | 'checkout-delayed' | 'amount-changed';

/** What the screen does after an overtime payment attempt. */
export interface OvertimeReaction {
  readonly closeSheet: boolean;
  /** Look at the booking again. */
  readonly refresh: boolean;
  readonly notice: OvertimeNotice | null;
  /** The server's or the card's own words for a failure, when they gave any. */
  readonly detail: string | null;
  readonly connectionDropped: boolean;
  /** For "amount-changed": the amount the sheet now shows. */
  readonly newAmountPaise: number | null;
}

const NOTHING: OvertimeReaction = { closeSheet: false, refresh: false, notice: null, detail: null, connectionDropped: false, newAmountPaise: null };
const DONE: OvertimeReaction = { ...NOTHING, closeSheet: true, refresh: true };

function failureDetails(failure: RequestFailure): Pick<OvertimeReaction, 'detail' | 'connectionDropped'> {
  return { detail: failure.message, connectionDropped: failure.kind === 'connection-dropped' };
}

/**
 * After paying overtime from the wallet. A failure whose outcome is unclear (the connection dropped, or the
 * server broke) may have taken the money, so the sheet closes and the booking is looked at again: the person is
 * never left on a Pay button that would charge them twice.
 */
export function walletOvertimeReaction(outcome: PayOvertimeWalletOutcome): OvertimeReaction {
  if (outcome.kind === 'paid') return DONE;
  if (outcome.kind === 'insufficient-balance') return { ...NOTHING, notice: 'insufficient-balance' };
  if (outcome.kind === 'amount-changed') return { ...NOTHING, notice: 'amount-changed', newAmountPaise: outcome.newAmountPaise };
  const details = failureDetails(outcome.failure);
  if (outcome.failure.outcomeUnknown) return { ...DONE, notice: 'not-confirmed', ...details };
  return { ...NOTHING, notice: 'failed', ...details };
}

/** After paying overtime by card or UPI. */
export function cardOvertimeReaction(outcome: PayOvertimeRazorpayOutcome): OvertimeReaction {
  switch (outcome.kind) {
    case 'checkout-started':
      return DONE;
    case 'received-pending':
      return { ...DONE, notice: 'checkout-delayed' };
    case 'cancelled':
      return NOTHING;
    case 'payment-failed':
      return { ...NOTHING, notice: 'failed', detail: outcome.description };
    case 'amount-changed':
      return { ...NOTHING, notice: 'amount-changed', newAmountPaise: outcome.newAmountPaise };
    case 'order-failed':
      return { ...NOTHING, notice: 'failed', refresh: outcome.failure.outcomeUnknown, ...failureDetails(outcome.failure) };
  }
}
