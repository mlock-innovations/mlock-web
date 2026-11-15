import { selectionParams } from './selection';
import type { LockerSelection } from './selection';

export type PinSetupMode = 'create' | 'change';

/** The "how long?" page. `hasPhone` says whether a phone is going in the locker. */
export function durationHref(selection: LockerSelection, hasPhone: boolean): string {
  const params = selectionParams(selection);
  params.set('hasPhone', String(hasPhone));
  return `/booking/duration?${params.toString()}`;
}

/**
 * The page where a PIN is created or changed before storing a phone. It carries the locker choice, not a
 * "next page" address, so that page works out where to go itself and nobody can steer a person elsewhere.
 */
export function pinSetupHref(mode: PinSetupMode, selection: LockerSelection): string {
  const params = selectionParams(selection);
  params.set('mode', mode);
  return `/booking/pin-setup?${params.toString()}`;
}
