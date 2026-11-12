import type { Api } from '@/lib/create-api';
import { invalidResponse, isRecord } from '@/lib/money-flow/read-helpers';
import { parseActiveBooking } from './parse-active-booking';
import { parseBookingEvents } from './parse-booking-events';
import { parseHistoryPage } from './parse-history-page';
import { parseLockerDetail } from './parse-locker-detail';
import type { LockerDetail } from './parse-locker-detail';
import type { ActiveBooking, BookingEvent } from './types';
import type { HistoryPage } from './history-types';

export const HISTORY_PAGE_SIZE = 10;

/**
 * The "data" of the server's answer. An answer without it is refused: reading it as "nothing there" would make
 * a broken answer look like "you have no booking", and the screen would then act on a booking being over.
 */
export function readData(response: unknown): unknown {
  if (!isRecord(response) || !('data' in response)) throw invalidResponse();
  return response['data'];
}

/**
 * The current booking, or null when the server clearly says there is none (or the booking is still waiting for
 * payment). Throws when the answer cannot be read. `deviceNowMs` is only for working out the server clock offset.
 */
export async function fetchActiveBooking(api: Pick<Api, 'get'>, token: string, deviceNowMs: number = Date.now()): Promise<ActiveBooking | null> {
  const response = await api.get<unknown>('/api/v1/bookings/active', token);
  return parseActiveBooking(readData(response), deviceNowMs);
}

/** The events of one booking, for its timeline. */
export async function fetchBookingTimeline(api: Pick<Api, 'get'>, token: string, bookingId: string): Promise<readonly BookingEvent[]> {
  const response = await api.get<unknown>(`/api/v1/bookings/${encodeURIComponent(bookingId)}`, token);
  return parseBookingEvents(readData(response));
}

/** One page of the booking history, starting at `offset`. */
export async function fetchHistoryPage(api: Pick<Api, 'get'>, token: string, offset: number): Promise<HistoryPage> {
  const response = await api.get<unknown>(`/api/v1/bookings/history?limit=${HISTORY_PAGE_SIZE}&offset=${offset}`, token);
  return parseHistoryPage(readData(response), { limit: HISTORY_PAGE_SIZE, offset });
}

/** The number, name and size of one locker. */
export async function fetchLockerDetail(api: Pick<Api, 'get'>, token: string, lockerId: string): Promise<LockerDetail> {
  const response = await api.get<unknown>(`/api/v1/lockers/${encodeURIComponent(lockerId)}`, token);
  return parseLockerDetail(readData(response));
}
