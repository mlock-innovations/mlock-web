import { describeBookingFailure } from './booking-errors';
import type { BookingFailure } from './booking-errors';

/**
 * What a screen needs to know about a request that failed: did the connection drop or did the server
 * answer, which words to show, and whether the outcome is unknown (the money may or may not have moved).
 * The same rules serve every money flow, so wallet and charges use the one the booking flow already tested.
 */
export type RequestFailure = BookingFailure;

export const describeRequestFailure: (error: unknown) => RequestFailure = describeBookingFailure;
