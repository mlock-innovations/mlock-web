import type { Api } from '@/lib/create-api';
import { describeRequestFailure } from '../request-failure';
import type { RequestFailure } from '../request-failure';
import { readOvertimeRequired } from './read-overtime-required';

export type RequestCheckoutOutcome =
  | { readonly kind: 'started' }
  | { readonly kind: 'overtime-required'; readonly overtimeAmountPaise: number }
  | { readonly kind: 'failed'; readonly failure: RequestFailure };

/**
 * Asks to check out. When the person is within their booked time the server unlocks the door ("started"); the
 * booking completes later, when the door closes. When they are over time the server answers "overtime-required"
 * with the amount, and the screen offers wallet or card.
 *
 * A dropped connection is "failed" with `failure.outcomeUnknown` true: the door may already be unlocking, so
 * the screen refreshes the booking instead of saying nothing happened.
 */
export async function requestCheckout(
  api: Pick<Api, 'post'>,
  token: string,
  bookingId: string,
): Promise<RequestCheckoutOutcome> {
  try {
    await api.post(`/api/v1/bookings/${encodeURIComponent(bookingId)}/checkout`, undefined, token);
    return { kind: 'started' };
  } catch (error) {
    const overtime = readOvertimeRequired(error);
    if (overtime !== null) return { kind: 'overtime-required', overtimeAmountPaise: overtime.overtimeAmountPaise };
    return { kind: 'failed', failure: describeRequestFailure(error) };
  }
}
