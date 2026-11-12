import type { Api } from '@/lib/create-api';
import { VERIFY_MAX_ATTEMPTS, VERIFY_POLL_MS } from '../constants';
import { pollUntil } from '../poll-until';
import type { Sleep } from '../sleep';
import { fetchDuesHistory } from './fetch-dues-history';
import type { DuesHistory } from './types';

export interface WaitForClearanceOptions {
  /** Replaced by a fake in tests. */
  readonly sleep?: Sleep;
  /** True once the screen is gone, so nothing else happens. */
  readonly shouldStop?: () => boolean;
  /** Called with every fresh list, so a screen can show the newest one. */
  readonly onHistory?: (history: DuesHistory) => void;
}

/**
 * After Razorpay says "paid", the server clears the charge when Razorpay's webhook arrives. This looks at the
 * list every 2 seconds, up to 15 times (about 30 seconds), and says true as soon as the charge is no longer
 * pending. A look that fails is not an answer.
 */
export async function waitForDueClearance(
  api: Pick<Api, 'get'>,
  token: string,
  dueId: string,
  options: WaitForClearanceOptions = {},
): Promise<boolean> {
  return pollUntil(
    async () => {
      const fresh = await fetchDuesHistory(api, token);
      options.onHistory?.(fresh);
      const row = fresh.dues.find((due) => due.id === dueId);
      return row !== undefined && row.status !== 'pending';
    },
    {
      attempts: VERIFY_MAX_ATTEMPTS,
      intervalMs: VERIFY_POLL_MS,
      sleep: options.sleep,
      shouldStop: options.shouldStop,
    },
  );
}
