import { invalidResponse, isRecord, readRequiredText, readText } from '../money-flow/read-helpers';
import { readFiniteNumber } from './read-extras';
import type { Locker, LockerStatus } from './types';

/** Only "available" and "maintenance" are told apart. Held, in use, offline and anything unknown read "unavailable". */
function readLockerStatus(value: unknown): LockerStatus {
  if (value === 'available') return 'available';
  if (value === 'maintenance') return 'maintenance';
  return 'unavailable';
}

/**
 * Reads the locker layout. The answer must hold a list; a locker with no id is left out, because it could not
 * be booked anyway. A locker's size is kept exactly as the server named it, because that name is what the price
 * and the booking are asked for.
 */
export function parseLockers(data: unknown): Locker[] {
  const list = isRecord(data) ? data['lockers'] : undefined;
  if (!Array.isArray(list)) throw invalidResponse();
  const lockers: Locker[] = [];
  for (const entry of list) {
    if (!isRecord(entry)) continue;
    let id: string;
    try {
      id = readRequiredText(entry['id']);
    } catch {
      continue;
    }
    lockers.push({
      id,
      lockerNumber: readText(entry['lockerNumber']),
      rowPosition: readFiniteNumber(entry['rowPosition']) ?? 0,
      columnPosition: readFiniteNumber(entry['columnPosition']) ?? 0,
      status: readLockerStatus(entry['status']),
      size: readText(entry['size']),
      displayName: readText(entry['displayName']),
      heightCm: readFiniteNumber(entry['heightCm']),
      widthCm: readFiniteNumber(entry['widthCm']),
      depthCm: readFiniteNumber(entry['depthCm']),
      maxWeightKg: readFiniteNumber(entry['maxWeightKg']),
    });
  }
  return lockers;
}
