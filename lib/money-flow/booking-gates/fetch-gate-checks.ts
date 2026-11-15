import type { Api } from '@/lib/create-api';
import { invalidResponse, isRecord, readRequiredText } from '../read-helpers';
import type { ApiEnvelope } from '../types';

/**
 * Does this person have a booking that stops them starting another? A paid booking (confirmed or active) does. A
 * booking that is only waiting for payment does not: the server replaces it when a new booking starts, so a booking
 * left behind by a closed tab can never lock the customer out. A status that cannot be read still counts as blocking.
 * Throws if the answer cannot be read at all, so an unreadable answer is "not known", never "no".
 */
export async function fetchHasActiveBooking(api: Pick<Api, 'get'>, token: string): Promise<boolean> {
  const response = await api.get<ApiEnvelope<unknown>>('/api/v1/bookings/active', token);
  if (!isRecord(response) || !('data' in response)) throw invalidResponse();
  const booking = response['data'];
  if (booking === null) return false;
  if (!isRecord(booking)) throw invalidResponse();
  readRequiredText(booking['id']);
  return booking['status'] !== 'pending';
}

/**
 * Does this person owe an outstanding charge from an earlier booking? Throws if the answer cannot be read.
 */
export async function fetchHasPendingDue(api: Pick<Api, 'get'>, token: string): Promise<boolean> {
  const response = await api.get<ApiEnvelope<unknown>>('/api/v1/wallet/dues', token);
  const data = isRecord(response) && isRecord(response['data']) ? response['data'] : null;
  if (data === null || !('due' in data)) throw invalidResponse();
  const due = data['due'];
  if (due === null) return false;
  if (!isRecord(due)) throw invalidResponse();
  readRequiredText(due['id']);
  return true;
}
