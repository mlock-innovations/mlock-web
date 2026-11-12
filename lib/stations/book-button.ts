import type { StationStatus } from './types';

export type BookButtonKey = 'station.maintenance' | 'station.unavailable' | 'station.bookNow' | 'station.closed';

/** The words on the Book Now button: the station's status first, then whether it is open right now. */
export function bookButtonKey(status: StationStatus, isOpen: boolean): BookButtonKey {
  if (status === 'maintenance') return 'station.maintenance';
  if (status === 'inactive') return 'station.unavailable';
  return isOpen ? 'station.bookNow' : 'station.closed';
}
