import type { PinSetupMode } from '@/lib/booking-flow/routes';
import type { PinStatus } from '@/lib/money-flow/phone-storage/pin-status';

/** A storage PIN is exactly this many digits. */
export const PIN_LENGTH = 6;

/** Keeps only the digits 0 to 9, and never more than a PIN holds, so pasted text or letters cannot get in. */
export function digitsOnly(text: string): string {
  return text.replace(/[^0-9]/g, '').slice(0, PIN_LENGTH);
}

export interface PinEntryState {
  readonly bothFilled: boolean;
  /** Both boxes are full and they differ. Shown only then, so nobody is told off while still typing. */
  readonly mismatch: boolean;
  readonly canSave: boolean;
}

/** What the two PIN boxes allow: saving needs both boxes full and the same. */
export function pinEntryState(pin: string, confirm: string): PinEntryState {
  const bothFilled = pin.length === PIN_LENGTH && confirm.length === PIN_LENGTH;
  const same = pin === confirm;
  return { bothFilled, mismatch: bothFilled && same === false, canSave: bothFilled && same };
}

/** Create when there is no PIN yet, change when there is one (a temporary PIN counts as one to change). */
export function pinMode(status: PinStatus): PinSetupMode {
  return status.hasPin ? 'change' : 'create';
}

/**
 * Whether Profile should nudge the person about their PIN, and how: no PIN yet, or only a temporary one.
 * An answer that is not known yet shows nothing, so nobody is told to set a PIN they already have.
 */
export function pinReminderMode(status: PinStatus | null): PinSetupMode | null {
  if (status === null) return null;
  if (status.hasPin && status.isTemporary === false) return null;
  return pinMode(status);
}

export type PinRowSubtitle = 'temporary' | 'set' | 'notSet';

/** Which line sits under the Security row on Profile. */
export function pinRowSubtitle(status: PinStatus): PinRowSubtitle {
  if (status.isTemporary) return 'temporary';
  return status.hasPin ? 'set' : 'notSet';
}

/** Reads the mode from an address. Anything but "change" means create. */
export function readPinMode(value: string | null): PinSetupMode {
  return value === 'change' ? 'change' : 'create';
}
