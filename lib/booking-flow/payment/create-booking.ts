import type { Api } from '@/lib/create-api';
import { describeBookingFailure } from '@/lib/money-flow/booking-errors';
import type { CreatedBooking } from '@/lib/money-flow/booking-types';
import { BOOKING_RETRY_DELAYS_MS } from '@/lib/money-flow/constants';
import { parseCreatedBooking } from '@/lib/money-flow/parse-created-booking';
import { sleep as realSleep } from '@/lib/money-flow/sleep';
import type { Sleep } from '@/lib/money-flow/sleep';
import type { ApiEnvelope } from '@/lib/money-flow/types';

export interface BookingRequest {
  readonly lockerId: string;
  readonly stationId: string;
  readonly durationMinutes: number;
  readonly useWallet: boolean;
  readonly couponCode: string | null;
  readonly phoneStored: boolean;
}

export interface CreateBookingOptions {
  readonly sleep?: Sleep;
  /** The clock, replaced by a fake in tests. */
  readonly now?: () => Date;
}

const REQUEST_IN_PROGRESS = 'REQUEST_IN_PROGRESS';

/**
 * True when it is safe and useful to send the same request again: no answer came back at all, or the server is
 * still busy with this very key. Every other failure is a real answer and is not repeated.
 */
export function isRetryableBookingFailure(error: unknown): boolean {
  const failure = describeBookingFailure(error);
  return failure.kind === 'connection-dropped' || failure.code === REQUEST_IN_PROGRESS;
}

/**
 * Asks the server to make the booking, as the phone app does. The request carries an Idempotency-Key, so
 * sending it again is safe: the server returns the booking it already made. The request (including its start
 * time) is built once and repeated unchanged after the waits in BOOKING_RETRY_DELAYS_MS. The last failure is
 * thrown when the waits run out.
 */
export async function createBooking(
  api: Pick<Api, 'post'>,
  token: string,
  request: BookingRequest,
  idempotencyKey: string,
  options: CreateBookingOptions = {},
): Promise<CreatedBooking> {
  const { sleep = realSleep, now = () => new Date() } = options;
  const body = {
    lockerId: request.lockerId,
    stationId: request.stationId,
    scheduledStart: now().toISOString(),
    durationMinutes: request.durationMinutes,
    useWallet: request.useWallet,
    couponCode: request.couponCode,
    phoneStored: request.phoneStored,
  };
  const headers = { 'Idempotency-Key': idempotencyKey };
  for (let attempt = 0; ; attempt += 1) {
    try {
      const response = await api.post<ApiEnvelope<unknown>>('/api/v1/bookings', body, token, { headers });
      return parseCreatedBooking(response?.data);
    } catch (error) {
      const delay = BOOKING_RETRY_DELAYS_MS[attempt];
      if (delay === undefined || !isRetryableBookingFailure(error)) throw error;
      await sleep(delay);
    }
  }
}
