export interface EstimateKeyParts {
  readonly stationId: string;
  readonly lockerSize: string;
  readonly durationMinutes: number | null;
  readonly couponCode: string | null;
}

/**
 * The cache names for prices and booking-length limits. Both carry "parsed" because they hold the checked
 * form of the answer; an older page keeps the server's raw answer under the plain names, and the two shapes
 * must never share an entry. The phone app's names are the same underneath, so "refresh everything under
 * estimate" still reaches these.
 */
export const PRICING_QUERY_KEYS = {
  limits: (stationId: string, lockerSize: string) => ['duration-limits', 'parsed', stationId, lockerSize] as const,
  estimate: (parts: EstimateKeyParts) =>
    ['estimate', 'parsed', parts.stationId, parts.lockerSize, parts.durationMinutes, parts.couponCode] as const,
} as const;
