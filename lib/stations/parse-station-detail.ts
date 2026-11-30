import {
  invalidResponse,
  isRecord,
  readNullableText,
  readRequiredText,
  readText,
} from '../money-flow/read-helpers';
import { readFiniteNumber, readTextOrNumber } from './read-extras';
import type { StationAmenity, StationDetail, StationPhoto, StationStatus } from './types';

const KNOWN_STATUSES: readonly StationStatus[] = ['active', 'maintenance', 'inactive'];

function readStatus(value: unknown): StationStatus {
  return KNOWN_STATUSES.find((status) => status === value) ?? 'inactive';
}

/** A photo needs a web address that starts with http:// or https://, so a strange address is never put on the page. */
function readPhotos(value: unknown): StationPhoto[] {
  if (!Array.isArray(value)) return [];
  const photos: StationPhoto[] = [];
  for (const entry of value) {
    if (!isRecord(entry)) continue;
    const id = entry['id'];
    const url = entry['url'];
    if (typeof id !== 'string' || id === '' || typeof url !== 'string' || !/^https?:\/\//i.test(url)) continue;
    photos.push({ id, url, isPrimary: entry['is_primary'] === true });
  }
  return photos;
}

function readAmenities(value: unknown): StationAmenity[] {
  if (!Array.isArray(value)) return [];
  const amenities: StationAmenity[] = [];
  for (const entry of value) {
    if (!isRecord(entry)) continue;
    const code = entry['code'];
    if (typeof code !== 'string' || code === '') continue;
    amenities.push({ code, displayName: readText(entry['display_name']) });
  }
  return amenities;
}

/**
 * Reads a station. Only the id is required. Everything else is for showing, so a missing field becomes empty text
 * instead of breaking the page. The one thing that is never guessed is the status: a status we do not know is
 * read as "inactive", which stops booking.
 */
export function parseStationDetail(data: unknown): StationDetail {
  const root = isRecord(data) ? data : null;
  if (root === null) throw invalidResponse();
  return {
    id: readRequiredText(root['id']),
    name: readText(root['name']),
    addressLine1: readText(root['address_line1']),
    addressLine2: readNullableText(root['address_line2']),
    area: readText(root['area']),
    city: readText(root['city']),
    state: readText(root['state']),
    pincode: readTextOrNumber(root['pincode']),
    latitude: readFiniteNumber(root['latitude']),
    longitude: readFiniteNumber(root['longitude']),
    status: readStatus(root['status']),
    isIndoor: root['is_indoor'] === true,
    contactPhone: readNullableText(root['contact_phone']),
    operatingHours: root['operating_hours'],
    photos: readPhotos(root['photos']),
    amenities: readAmenities(root['amenities']),
  };
}

/** The photo to lead with: the one marked primary, otherwise the first. */
export function primaryPhoto(photos: readonly StationPhoto[]): StationPhoto | null {
  return photos.find((photo) => photo.isPrimary) ?? photos[0] ?? null;
}
