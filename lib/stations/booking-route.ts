import { selectionParams } from '../booking-flow/selection';
import type { Locker } from './types';

/**
 * The page that comes after choosing a locker: "are you storing a phone?". The choice travels in the address,
 * written with URLSearchParams so no value can change the others. The station's opening hours are NOT in the
 * address; the next pages read them from the cached station instead.
 */
export function phoneStorageHref(stationId: string, locker: Pick<Locker, 'id' | 'lockerNumber' | 'size' | 'displayName'>): string {
  const params = selectionParams({
    stationId,
    lockerId: locker.id,
    lockerNumber: locker.lockerNumber,
    lockerSize: locker.size,
    lockerName: locker.displayName,
  });
  return `/booking/phone-storage?${params.toString()}`;
}
