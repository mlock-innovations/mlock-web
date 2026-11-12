import { sizeLabel } from '@/lib/stations/locker-layout';
import type { Translate } from '@/lib/stations/locker-layout';
import type { LockerSelection } from '@/lib/booking-flow/selection';

/** The name of the chosen locker's size for display: the name the server gave it, else the size's own label. */
export function lockerLabel(selection: Pick<LockerSelection, 'lockerName' | 'lockerSize'>, t: Translate): string {
  return selection.lockerName === '' ? sizeLabel(selection.lockerSize, t) : selection.lockerName;
}
