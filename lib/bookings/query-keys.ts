/**
 * The cache names for the booking screens. They start with the same words as the older pages' names, so
 * "refresh ['active-booking']" still reaches them, but each is its own entry: this screen keeps its own typed
 * copy and the older pages keep theirs.
 */
export const ACTIVE_BOOKING_KEY = ['active-booking', 'parsed'] as const;

export const bookingTimelineKey = (bookingId: string): readonly ['booking-timeline', 'parsed', string] => ['booking-timeline', 'parsed', bookingId];

export const BOOKING_TIMELINE_PREFIX = ['booking-timeline', 'parsed'] as const;

/** The booking history list (paged). */
export const BOOKING_HISTORY_KEY = ['booking-history', 'parsed'] as const;

export const lockerDetailKey = (lockerId: string): readonly ['locker-detail', 'parsed', string] => ['locker-detail', 'parsed', lockerId];

/** One booking for its detail page: the booking and its events. */
export const bookingDetailKey = (bookingId: string): readonly ['booking-detail', 'parsed', string] => ['booking-detail', 'parsed', bookingId];

/** One locker's full facts for the detail page (the active screen keeps its own, smaller copy under lockerDetailKey). */
export const lockerSpecsKey = (lockerId: string): readonly ['locker-specs', 'parsed', string] => ['locker-specs', 'parsed', lockerId];
