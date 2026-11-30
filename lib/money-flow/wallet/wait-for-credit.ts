import type { Api } from '@/lib/create-api';
import { VERIFY_MAX_ATTEMPTS, VERIFY_POLL_MS } from '../constants';
import { pollUntil } from '../poll-until';
import type { Sleep } from '../sleep';
import { fetchWalletBalance } from './fetch-balance';
import type { WalletBalance } from './types';

export interface WaitForCreditOptions {
  /** Replaced by a fake in tests. */
  readonly sleep?: Sleep;
  /** True once the screen is gone, so nothing else happens. */
  readonly shouldStop?: () => boolean;
  /** Called with every balance seen, so a screen can show the newest one. */
  readonly onBalance?: (balance: WalletBalance) => void;
}

/**
 * After Razorpay says "paid", the server credits the wallet when Razorpay's webhook arrives, which takes a
 * few seconds. This looks at the real balance every 2 seconds, up to 15 times (about 30 seconds), and says
 * true as soon as it is above what it was before the top-up. A look that fails is not an answer.
 */
export async function waitForTopupCredit(
  api: Pick<Api, 'get'>,
  token: string,
  balanceBeforePaise: number,
  options: WaitForCreditOptions = {},
): Promise<boolean> {
  return pollUntil(
    async () => {
      const balance = await fetchWalletBalance(api, token);
      options.onBalance?.(balance);
      return balance.balancePaise > balanceBeforePaise;
    },
    {
      attempts: VERIFY_MAX_ATTEMPTS,
      intervalMs: VERIFY_POLL_MS,
      sleep: options.sleep,
      shouldStop: options.shouldStop,
    },
  );
}
