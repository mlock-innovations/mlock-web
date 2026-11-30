/**
 * Every cached station question has one key, built in one place, so a screen can never ask under a different
 * spelling. The three station keys carry "parsed" because they hold the checked camelCase form. Older pages
 * keep the server's answer as it arrived under the plain names (for example ["station-detail", id]), and the
 * two shapes must never share an entry. Refreshing everything under the plain name still reaches these.
 */
export const STATION_QUERY_KEYS = {
  detail: (stationId: string) => ['station-detail', 'parsed', stationId] as const,
  availability: (stationId: string) => ['station-availability', 'parsed', stationId] as const,
  lockers: (stationId: string) => ['lockers', 'parsed', stationId] as const,
  activeBookingCheck: ['gate-active-booking'] as const,
  pendingDueCheck: ['gate-pending-due'] as const,
} as const;
