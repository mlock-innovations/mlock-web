export interface StationAmenityItem {
  code: string;
  display_name: string;
}

export interface StationListSizeAvailability {
  size: string;
  available: number;
  total: number;
}

export interface StationListItem {
  id: string;
  name: string;
  slug?: string;
  city: string;
  address_line1: string;
  address_line2?: string;
  landmark?: string;
  area: string;
  latitude: number;
  longitude: number;
  status: string;
  is_indoor: boolean;
  contact_phone?: string;
  operating_hours: Record<string, { open: string; close: string; closed?: boolean }>;
  amenities: StationAmenityItem[];
  available_count: number;
  total_count: number;
  sizes: StationListSizeAvailability[];
}

export interface StationsResponse {
  success: boolean;
  data: StationListItem[];
}

export interface StationDetailAvailabilitySize {
  size: string;
  displayName: string;
  heightCm: number;
  widthCm: number;
  depthCm: number;
  maxWeightKg: number;
  total: number;
  available: number;
}

export interface StationDetailAvailability {
  stationId: string;
  sizes: StationDetailAvailabilitySize[];
  totalAvailable: number;
  totalLockers: number;
  cachedAt: string;
}

export interface StationDetailPhoto {
  id: string;
  station_id: string;
  url: string;
  blob_name: string;
  display_order: number;
  created_at: string;
}

export interface StationDetailPartner {
  id: string;
  business_name: string;
  contact_name: string;
  contact_email: string;
  contact_phone: string;
}

export interface StationDetail {
  id: string;
  name: string;
  slug?: string;
  city: string;
  address_line1: string;
  address_line2?: string;
  landmark?: string;
  area: string;
  latitude: number;
  longitude: number;
  status: string;
  is_indoor: boolean;
  contact_phone?: string;
  operating_hours: Record<string, { open: string; close: string; closed?: boolean }>;
  amenities: StationAmenityItem[];
  photos: StationDetailPhoto[];
  partner: StationDetailPartner | null;
  availability: StationDetailAvailability | null;
}

export interface StationResponse {
  success: boolean;
  data: StationDetail;
}

// ─────────────────────────────────────────────────────────────────────────
// Shape returned by /api/v1/stations/search/nearby, /search/by-name, and
// /stations/saved. Distinct from the `StationListItem`/`StationDetail` types
// above, which are used only by the public SEO/marketing station pages and
// have different shapes. Confirmed against mlock-mobile's
// src/components/map/types.ts.
// ─────────────────────────────────────────────────────────────────────────
export interface NearbyStationPhoto {
  id: string;
  url: string;
  is_primary: boolean;
}

export interface NearbyStation {
  id: string;
  name: string;
  address_line1: string;
  address_line2: string | null;
  area: string;
  city: string;
  state: string;
  status: string;
  latitude: number;
  longitude: number;
  available_count: string; // NOTE: string, not number — requires parseInt()
  total_count: string;     // NOTE: string, not number — requires parseInt()
  distance_meters: number;
  is_indoor: boolean;
  photos?: NearbyStationPhoto[];
}
