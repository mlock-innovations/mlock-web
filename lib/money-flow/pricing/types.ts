/** The price the server works out for a locker size, a length of time and an optional coupon. */
export interface PriceEstimate {
  readonly lockerSize: string;
  readonly durationMinutes: number;
  readonly baseAmountPaise: number;
  readonly couponDiscountPaise: number;
  /** The coupon the server actually applied; null when none was. */
  readonly couponCode: string | null;
  readonly totalPaise: number;
}

/** The shortest and longest booking the server accepts for this locker size at this station. */
export interface DurationLimits {
  readonly minMinutes: number;
  readonly maxMinutes: number;
}

export interface EstimateRequest {
  readonly lockerSize: string;
  readonly stationId: string;
  readonly durationMinutes: number;
  readonly couponCode: string | null;
}

export interface DayHours {
  readonly open: string;
  readonly close: string;
}

/** Opening hours by lowercase day name: monday, tuesday, ... A day that is missing means closed. */
export type OperatingHours = Readonly<Record<string, DayHours>>;
