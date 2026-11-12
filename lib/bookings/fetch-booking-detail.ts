import type { Api } from '@/lib/create-api';
import type { BookingDetailData } from './booking-detail-types';
import { readData } from './fetch-booking-data';
import { parseBookingDetail } from './parse-booking-detail';
import { parseLockerSpecs } from './parse-locker-specs';
import type { LockerSpecs } from './parse-locker-specs';

/** One booking with its events, for its detail page. An answer that cannot be read is refused, never shown as empty. */
export async function fetchBookingDetail(api: Pick<Api, 'get'>, token: string, bookingId: string): Promise<BookingDetailData> {
  const response = await api.get<unknown>(`/api/v1/bookings/${encodeURIComponent(bookingId)}`, token);
  return parseBookingDetail(readData(response));
}

/** The full facts of one locker: size in cm, weight limit, place in the station, state. */
export async function fetchLockerSpecs(api: Pick<Api, 'get'>, token: string, lockerId: string): Promise<LockerSpecs> {
  const response = await api.get<unknown>(`/api/v1/lockers/${encodeURIComponent(lockerId)}`, token);
  return parseLockerSpecs(readData(response));
}
