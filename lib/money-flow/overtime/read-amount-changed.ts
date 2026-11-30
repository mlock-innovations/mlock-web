import { ApiError } from '@/lib/api-error';
import { isPaise, isRecord } from '../read-helpers';

export const OVERTIME_AMOUNT_CHANGED_CODE = 'OVERTIME_AMOUNT_CHANGED';

/** What the server says when the overtime is no longer the amount the person was shown. */
export interface AmountChanged {
  /** What is due now, in paise. Always a whole number above zero. */
  readonly newAmountPaise: number;
}

/**
 * Reads the "the amount has changed, nothing was charged" refusal from a failed overtime payment. It is only that
 * refusal when the server said 409 with the code OVERTIME_AMOUNT_CHANGED AND named a new amount that is a whole
 * number of paise above zero. Anything else is null, so an amount we cannot trust is never shown as something to pay.
 *
 * The server's body is { success: false, error: { code, message, details: { overtime_amount_paise } } } and the
 * request client keeps that whole body on `error.data`.
 */
export function readAmountChanged(error: unknown): AmountChanged | null {
  if (!(error instanceof ApiError) || error.status !== 409 || error.code !== OVERTIME_AMOUNT_CHANGED_CODE) return null;
  const body = isRecord(error.data) ? error.data : null;
  const failure = isRecord(body?.['error']) ? body['error'] : null;
  const details = isRecord(failure?.['details']) ? failure['details'] : null;
  const amount = details?.['overtime_amount_paise'];
  if (!isPaise(amount) || amount === 0) return null;
  return { newAmountPaise: amount };
}
