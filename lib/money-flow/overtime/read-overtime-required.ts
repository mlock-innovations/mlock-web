import { ApiError } from '@/lib/api-error';
import { isPaise, isRecord } from '../read-helpers';
import type { OvertimeRequired } from './types';

export const OVERTIME_REQUIRED_CODE = 'OVERTIME_PAYMENT_REQUIRED';

/**
 * Reads the "pay for your extra time first" answer from a failed checkout. It is only that answer when the
 * server said 402 with the code OVERTIME_PAYMENT_REQUIRED AND named an amount that is a whole number of paise
 * above zero. Anything else is null, so an amount we cannot trust is never shown as something to pay (the phone
 * app falls back to 0 here; the website refuses instead).
 *
 * The server's body is { success: false, error: { code, message, data: { overtime_amount_paise } } } and the
 * request client keeps that whole body on `error.data`.
 */
export function readOvertimeRequired(error: unknown): OvertimeRequired | null {
  if (!(error instanceof ApiError) || error.status !== 402 || error.code !== OVERTIME_REQUIRED_CODE) return null;
  const body = isRecord(error.data) ? error.data : null;
  const failure = isRecord(body?.['error']) ? body['error'] : null;
  const details = isRecord(failure?.['data']) ? failure['data'] : null;
  const amount = details?.['overtime_amount_paise'];
  if (!isPaise(amount) || amount === 0) return null;
  return { overtimeAmountPaise: amount };
}
