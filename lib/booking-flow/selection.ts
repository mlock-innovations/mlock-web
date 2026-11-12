import { sizeLabel } from '../stations/locker-layout';
import type { Translate } from '../stations/locker-layout';

/** The locker a person chose. It travels from page to page in the address, so a refresh keeps it. */
export interface LockerSelection {
  readonly stationId: string;
  readonly lockerId: string;
  /** For display only. May be empty. */
  readonly lockerNumber: string;
  /** The size exactly as the server named it. The price and the booking are asked for by this name. */
  readonly lockerSize: string;
  /** For display only. May be empty. */
  readonly lockerName: string;
}

/** Written with URLSearchParams so no value can change another, in one fixed order. */
export function selectionParams(selection: LockerSelection): URLSearchParams {
  return new URLSearchParams({
    stationId: selection.stationId,
    lockerId: selection.lockerId,
    lockerNumber: selection.lockerNumber,
    lockerSize: selection.lockerSize,
    lockerName: selection.lockerName,
  });
}

function required(value: string | null): string | null {
  return value === null || value.trim() === '' ? null : value;
}

/**
 * Reads the choice back from an address. The station, the locker and the size must be there, because the price
 * and the booking depend on them; without any one of them there is no choice (null) and the page says so. The
 * number and the name only decorate the page, so a missing one is empty text.
 */
export function readSelection(get: (key: string) => string | null): LockerSelection | null {
  const stationId = required(get('stationId'));
  const lockerId = required(get('lockerId'));
  const lockerSize = required(get('lockerSize'));
  if (stationId === null || lockerId === null || lockerSize === null) return null;
  return {
    stationId,
    lockerId,
    lockerNumber: get('lockerNumber') ?? '',
    lockerSize,
    lockerName: get('lockerName') ?? '',
  };
}

/** One line naming the locker, for example "Small · A1". */
export function lockerSummary(selection: Pick<LockerSelection, 'lockerName' | 'lockerSize' | 'lockerNumber'>, t: Translate): string {
  const name = selection.lockerName !== '' ? selection.lockerName : sizeLabel(selection.lockerSize, t);
  return selection.lockerNumber !== '' ? `${name} · ${selection.lockerNumber}` : name;
}
