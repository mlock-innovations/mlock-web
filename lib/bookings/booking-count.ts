import type { Api } from '@/lib/create-api';
import { invalidResponse, isRecord } from '@/lib/money-flow/read-helpers';

/** A count written as plain digits in text, which a database can send for large counts. */
const DIGITS_ONLY = /^[0-9]{1,15}$/;

/**
 * Reads the `data` part of GET /api/v1/bookings/count: a whole number of bookings, never negative.
 * It arrives as a number or as plain digits in text; anything else is refused so the tile can show a dash
 * instead of a made-up number.
 */
export function parseBookingCount(data: unknown): number {
  if (isRecord(data)) {
    const count = data.count;
    if (typeof count === 'number' && Number.isSafeInteger(count) && count >= 0) return count;
    if (typeof count === 'string' && DIGITS_ONLY.test(count)) {
      const parsed = Number(count);
      if (Number.isSafeInteger(parsed)) return parsed;
    }
  }
  throw invalidResponse();
}

/** How many bookings the signed-in user has made in total. */
export async function fetchBookingCount(api: Pick<Api, 'get'>, token: string): Promise<number> {
  const response = await api.get<{ readonly data?: unknown } | undefined>('/api/v1/bookings/count', token);
  return parseBookingCount(response?.data);
}
