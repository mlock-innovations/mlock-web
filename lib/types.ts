export interface Station {
  id: string;
  name: string;
  slug: string;
  city: string;
  address_line1: string;
  address_line2?: string;
  landmark?: string;
  area: string;
  latitude: number;
  longitude: number;
  is_active: boolean;
  is_indoor: boolean;
  contact_phone?: string;
  operating_hours: Record<string, { open: string; close: string }>;
  amenities: {
    cctv: boolean;
    covered: boolean;
    accessible: boolean;
    open_24h: boolean;
  };
  photos: string[];
  availability?: {
    small: { total: number; available: number };
    medium: { total: number; available: number };
    large: { total: number; available: number };
  };
}

export interface StationsResponse {
  success: boolean;
  data: Station[];
}

export interface StationResponse {
  success: boolean;
  data: Station;
}
