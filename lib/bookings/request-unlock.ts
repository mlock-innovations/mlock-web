import type { Api } from '@/lib/create-api';
import { describeRequestFailure } from '@/lib/money-flow/request-failure';
import type { RequestFailure } from '@/lib/money-flow/request-failure';

export type UnlockOutcome =
  | { readonly kind: 'requested' }
  | { readonly kind: 'failed'; readonly failure: RequestFailure };

/**
 * Asks the server to open the door of this booking. "requested" only means the server accepted the request: the
 * station then opens the door and reports it back, so the screen keeps waiting for the door state itself to
 * change and infers nothing from this answer.
 *
 * A dropped connection is "failed" with `failure.outcomeUnknown` true: the door may already be opening, so the
 * screen refreshes the booking instead of saying nothing happened.
 */
export async function requestUnlock(api: Pick<Api, 'post'>, token: string, bookingId: string): Promise<UnlockOutcome> {
  try {
    await api.post(`/api/v1/locker-control/bookings/${encodeURIComponent(bookingId)}/unlock`, undefined, token);
    return { kind: 'requested' };
  } catch (error) {
    return { kind: 'failed', failure: describeRequestFailure(error) };
  }
}
