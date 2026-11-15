import type { Api } from '@/lib/create-api';
import { isPaise, isRecord } from '../read-helpers';

export type OvertimeQuoteOutcome =
  /** What the server says is owed for overtime right now. 0 means nothing is owed any more. */
  | { readonly kind: 'quote'; readonly amountPaise: number }
  /** The server could not be asked, or its answer could not be trusted. */
  | { readonly kind: 'unavailable' };

/**
 * Asks the server what the person would pay for overtime if they paid right now. The overtime keeps growing every
 * minute, so the Pay Overtime sheet asks again every few seconds to keep its amount honest.
 *
 * It never throws. A dropped connection, a server problem or an answer we cannot read all mean "unavailable", and
 * the sheet simply keeps the last amount it trusted. That is safe: the amount the person saw is sent with the
 * payment, and the server refuses it if the real amount has moved on.
 */
export async function fetchOvertimeQuote(
  api: Pick<Api, 'get'>,
  token: string,
  bookingId: string,
): Promise<OvertimeQuoteOutcome> {
  try {
    const answer: unknown = await api.get(`/api/v1/bookings/${encodeURIComponent(bookingId)}/overtime-quote`, token);
    if (!isRecord(answer) || answer['success'] !== true) return { kind: 'unavailable' };
    const data = answer['data'];
    if (!isRecord(data)) return { kind: 'unavailable' };
    const amount = data['overtime_amount_paise'];
    if (!isPaise(amount)) return { kind: 'unavailable' };
    return { kind: 'quote', amountPaise: amount };
  } catch {
    return { kind: 'unavailable' };
  }
}
