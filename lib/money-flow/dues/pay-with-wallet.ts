import type { Api } from '@/lib/create-api';
import { describeRequestFailure } from '../request-failure';
import type { RequestFailure } from '../request-failure';

export type PayDueWithWalletOutcome =
  | { readonly kind: 'paid' }
  | { readonly kind: 'failed'; readonly failure: RequestFailure };

/**
 * Pays one outstanding charge from the wallet. If the connection drops, `failure.outcomeUnknown` is true:
 * the money may have moved, so the screen must refresh the list and say "check your charges" instead of
 * "payment failed".
 */
export async function payDueWithWallet(
  api: Pick<Api, 'post'>,
  token: string,
  dueId: string,
): Promise<PayDueWithWalletOutcome> {
  try {
    await api.post('/api/v1/wallet/dues/pay', { booking_due_id: dueId, payment_method: 'wallet' }, token);
    return { kind: 'paid' };
  } catch (error) {
    return { kind: 'failed', failure: describeRequestFailure(error) };
  }
}
