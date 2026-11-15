import { sleep as realSleep } from './sleep';
import type { Sleep } from './sleep';

export interface PollOptions {
  /** How many times to check before giving up. */
  readonly attempts: number;
  /** How long to wait before each check. */
  readonly intervalMs: number;
  /** Replaced by a fake in tests. */
  readonly sleep?: Sleep;
  /** Asked before and after every wait; true means the screen is gone and nothing else should happen. */
  readonly shouldStop?: () => boolean;
}

/**
 * Checks again and again until the check says yes. It waits first, because the thing being waited for
 * (a webhook crediting the wallet) never happens instantly. A check that fails is not an answer, so it is
 * simply tried again. Returns true as soon as a check passes, false when the attempts run out or it is
 * told to stop.
 */
export async function pollUntil(check: () => Promise<boolean>, options: PollOptions): Promise<boolean> {
  const { attempts, intervalMs, sleep = realSleep, shouldStop } = options;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    if (shouldStop?.()) return false;
    await sleep(intervalMs);
    if (shouldStop?.()) return false;
    try {
      if (await check()) return true;
    } catch {
      // A failed check is not a failed payment: keep checking.
    }
  }
  return false;
}
