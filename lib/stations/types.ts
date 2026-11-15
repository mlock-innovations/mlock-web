export type StationStatus = 'active' | 'maintenance' | 'inactive';

export interface StationPhoto {
  readonly id: string;
  readonly url: string;
  readonly isPrimary: boolean;
}

export interface StationAmenity {
  readonly code: string;
  readonly displayName: string;
}

/** A station as the detail page needs it (camelCase). The server's snake_case is read once, in parse-station-detail.ts. */
export interface StationDetail {
  readonly id: string;
  readonly name: string;
  readonly addressLine1: string;
  readonly addressLine2: string | null;
  readonly area: string;
  readonly city: string;
  readonly state: string;
  readonly pincode: string;
  readonly latitude: number | null;
  readonly longitude: number | null;
  /** A status we do not know is read as 'inactive', so an odd value can never open a station for booking. */
  readonly status: StationStatus;
  readonly isIndoor: boolean;
  readonly contactPhone: string | null;
  /** The server's opening hours exactly as sent. Read with `isOpenNow` and `readWeeklyHours`, never directly. */
  readonly operatingHours: unknown;
  readonly photos: readonly StationPhoto[];
  readonly amenities: readonly StationAmenity[];
}

export interface SizeAvailability {
  readonly size: string;
  readonly displayName: string;
  readonly total: number;
  readonly available: number;
}

export interface StationAvailability {
  readonly sizes: readonly SizeAvailability[];
  readonly totalAvailable: number;
  readonly totalLockers: number;
}

/** What a customer is told about one locker. Held, in use, offline and unknown all read "unavailable" on purpose. */
export type LockerStatus = 'available' | 'maintenance' | 'unavailable';

export interface Locker {
  readonly id: string;
  readonly lockerNumber: string;
  readonly rowPosition: number;
  readonly columnPosition: number;
  readonly status: LockerStatus;
  /** The size exactly as the server named it ('phone', 'small', 'medium', 'large' or something newer). */
  readonly size: string;
  readonly displayName: string;
  readonly heightCm: number | null;
  readonly widthCm: number | null;
  readonly depthCm: number | null;
  readonly maxWeightKg: number | null;
}
