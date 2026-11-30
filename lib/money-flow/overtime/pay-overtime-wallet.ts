import { ApiError } from '@/lib/api-error';
import type { Api } from '@/lib/create-api';
import { describeRequestFailure } from '../request-failure';
import type { RequestFailure } from '../request-failure';
import { invalidResponse, isRecord } from '../read-helpers';
import { readAmountChanged } from './read-amount-changed';

export type PayOvertimeWalletOutcome =
  | { readonly kind: 'paid' }
  | { readonly kind: 'insufficient-balance' }
  | { readonly kind: 'amount-changed'; readonly newAmountPaise: number }
  | { readonly kind: 'failed'; readonly failure: RequestFailure };

/**
 * Pays the overtime from the wallet. "paid" only when the server says success: an answer that is not a clear
 * success is "failed" with `outcomeUnknown` true, because the money may have moved. A dropped connection is the
 * same: the screen must refresh and say "check your booking", never "payment failed".
 *
 * Overtime grows every minute, so the request names the amount the person was shown. When that is no longer the
 * amount due, the server charges nothing and says what is due now: the outcome is "amount-changed", and the screen
 * shows the new amount and asks again. The phone app does not send the amount yet and is charged the amount due.
 */
export async function payOvertimeWithWallet(
  api: Pick<Api, 'post'>,
  token: string,
  bookingId: string,
  shownAmountPaise: number,
): Promise<PayOvertimeWalletOutcome> {
  try {
    const response = await api.post<unknown>(
      `/api/v1/bookings/${encodeURIComponent(bookingId)}/overtime-payment`,
      { paymentMethod: 'wallet', expectedAmountPaise: shownAmountPaise },
      token,
    );
    if (!isRecord(response) || response['success'] !== true) throw invalidResponse();
    return { kind: 'paid' };
  } catch (error) {
    if (error instanceof ApiError && error.code === 'INSUFFICIENT_BALANCE') return { kind: 'insufficient-balance' };
    const changed = readAmountChanged(error);
    if (changed !== null) return { kind: 'amount-changed', newAmountPaise: changed.newAmountPaise };
    return { kind: 'failed', failure: describeRequestFailure(error) };
  }
}
