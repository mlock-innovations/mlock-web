import type { Api } from '@/lib/create-api';
import { VERIFY_MAX_ATTEMPTS, VERIFY_POLL_MS } from '../constants';
import { pollUntil } from '../poll-until';
import { isRecord } from '../read-helpers';
import type { Sleep } from '../sleep';

export interface WaitForCheckoutOptions {
  /** Replaced by a fake in tests. */
  readonly sleep?: Sleep;
  /** True once the screen is gone. */
  readonly shouldStop?: () => boolean;
}

/**
 * After the card payment, the server finishes the checkout when Razorpay's signed webhook arrives. This looks at
 * the booking every 2 seconds, up to 15 times (about 30 seconds), and says true as soon as the booking is
 * completed or its checkout has been requested (the door is unlocking). A look that fails is not an answer.
 */
export async function waitForCheckoutStarted(
  api: Pick<Api, 'get'>,
  token: string,
  bookingId: string,
  options: WaitForCheckoutOptions = {},
): Promise<boolean> {
  return pollUntil(
    async () => {
      const response = await api.get<unknown>(`/api/v1/bookings/${encodeURIComponent(bookingId)}`, token);
      const data = isRecord(response) && isRecord(response['data']) ? response['data'] : null;
      const booking = data !== null && isRecord(data['booking']) ? data['booking'] : null;
      if (booking === null) return false;
      const requestedAt = booking['checkout_requested_at'];
      return booking['status'] === 'completed' || (typeof requestedAt === 'string' && requestedAt !== '');
    },
    {
      attempts: VERIFY_MAX_ATTEMPTS,
      intervalMs: VERIFY_POLL_MS,
      sleep: options.sleep,
      shouldStop: options.shouldStop,
    },
  );
}
