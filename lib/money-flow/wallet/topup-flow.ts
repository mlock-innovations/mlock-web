import type { Api } from '@/lib/create-api';
import type { RequestFailure } from '../request-failure';
import type { Sleep } from '../sleep';
import { runTopup } from './run-topup';
import type { TopupContext, TopupInput } from './run-topup';
import type { WalletBalance } from './types';
import { waitForTopupCredit } from './wait-for-credit';

export interface TopupFlowContext extends TopupContext {
  /** The flow also looks at the balance after a payment, so it needs "get" as well as "post". */
  readonly api: Pick<Api, 'get' | 'post'>;
  /** Replaced by a fake in tests. */
  readonly sleep?: Sleep;
  /** True once the screen is gone, so no more looks at the balance are made. */
  readonly shouldStop?: () => boolean;
  /** Called once Razorpay has taken the payment and the wait for the credit begins. */
  readonly onConfirming?: () => void;
  /** Called with every balance seen while waiting, so the screen can show the newest one. */
  readonly onBalance?: (balance: WalletBalance) => void;
}

export interface TopupFlowInput extends TopupInput {
  /** The balance before this top-up; the credit has arrived once the balance is above it. */
  readonly balanceBeforePaise: number;
}

/**
 * How a whole top-up ended, from the tap on Add to the money showing in the wallet.
 * "credit-pending" means the payment went through but the wallet has not shown it yet after the full wait:
 * the money is safe and the server will credit it, so the person is told to check back, never to pay again.
 */
export type TopupFlowOutcome =
  | { readonly kind: 'credited'; readonly amountPaise: number }
  | { readonly kind: 'credit-pending'; readonly amountPaise: number }
  | { readonly kind: 'cancelled' }
  | { readonly kind: 'payment-failed'; readonly description: string | null }
  | { readonly kind: 'order-failed'; readonly failure: RequestFailure };

/**
 * One complete top-up: make the order, open the payment window, and if the payment was taken, wait until the
 * wallet really shows the money. Anything other than a taken payment ends straight away without waiting.
 */
export async function runTopupFlow(
  context: TopupFlowContext,
  input: TopupFlowInput,
): Promise<TopupFlowOutcome> {
  const outcome = await runTopup(context, { amountPaise: input.amountPaise, prefill: input.prefill });
  if (outcome.kind !== 'paid') return outcome;

  context.onConfirming?.();
  const credited = await waitForTopupCredit(context.api, context.token, input.balanceBeforePaise, {
    sleep: context.sleep,
    shouldStop: context.shouldStop,
    onBalance: context.onBalance,
  });
  return { kind: credited ? 'credited' : 'credit-pending', amountPaise: outcome.amountPaise };
}
