import { invalidResponse, isRecord, readText, readWholeNumber } from '../money-flow/read-helpers';
import type { SizeAvailability, StationAvailability } from './types';

/**
 * Reads how many lockers are free. The two totals must be whole numbers, because the "choose a locker" button
 * depends on them; a size row that cannot be read is left out.
 */
export function parseStationAvailability(data: unknown): StationAvailability {
  const root = isRecord(data) && isRecord(data['availability']) ? data['availability'] : null;
  if (root === null) throw invalidResponse();
  const sizes: SizeAvailability[] = [];
  const rawSizes = root['sizes'];
  if (Array.isArray(rawSizes)) {
    for (const entry of rawSizes) {
      if (!isRecord(entry)) continue;
      const size = entry['size'];
      const total = entry['total'];
      const available = entry['available'];
      if (typeof size !== 'string' || size === '') continue;
      if (typeof total !== 'number' || !Number.isInteger(total) || total < 0) continue;
      if (typeof available !== 'number' || !Number.isInteger(available) || available < 0) continue;
      sizes.push({ size, displayName: readText(entry['displayName']) || size, total, available });
    }
  }
  return {
    sizes,
    totalAvailable: readWholeNumber(root['totalAvailable'], 0),
    totalLockers: readWholeNumber(root['totalLockers'], 0),
  };
}
