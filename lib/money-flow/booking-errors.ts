import { ApiError } from '@/lib/api-error';

/** The server's code for "the first request with this key is still being worked on". */
export const REQUEST_IN_PROGRESS = 'REQUEST_IN_PROGRESS';

/** True when the request never got an answer at all: no connection, or it timed out. */
export function gotNoAnswer(error: unknown): boolean {
  return error instanceof ApiError && error.isNetwork;
}

/**
 * True when repeating the same booking request is safe and worthwhile. It is safe because every booking
 * request carries an Idempotency-Key, so the server returns the booking it already made.
 */
export function isRetryableBookingError(error: unknown): boolean {
  return gotNoAnswer(error) || (error instanceof ApiError && error.code === REQUEST_IN_PROGRESS);
}

/**
 * True when we cannot tell whether the booking was made. The same key must then be kept, so the next tap
 * replays that booking instead of starting a second one. A clear "no" from the server is not unknown.
 */
export function isOutcomeUnknown(error: unknown): boolean {
  return isRetryableBookingError(error) || (error instanceof ApiError && error.status >= 500);
}

export type BookingFailureKind = 'connection-dropped' | 'server';

export interface BookingFailure {
  kind: BookingFailureKind;
  /** The server's own words, safe to show. Null for a dropped connection (the screen has its own wording) and for non-API errors. */
  message: string | null;
  code: string | null;
  outcomeUnknown: boolean;
}

/** Explains a failed booking request for the payment screen. The screen turns `kind` into dictionary text. */
export function describeBookingFailure(error: unknown): BookingFailure {
  if (!(error instanceof ApiError)) {
    return { kind: 'server', message: null, code: null, outcomeUnknown: false };
  }
  if (gotNoAnswer(error)) {
    return { kind: 'connection-dropped', message: null, code: error.code, outcomeUnknown: true };
  }
  return { kind: 'server', message: error.message, code: error.code, outcomeUnknown: isOutcomeUnknown(error) };
}
