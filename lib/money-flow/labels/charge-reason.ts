import type { WalletCharge } from '../dues/types';

/**
 * The dictionary key for a charge's reason, so the screen can translate it. Any reason it does not know gets
 * the general key, so a raw code is never shown to a person.
 */
export function chargeReasonKey(reason: string): string {
  switch (reason) {
    case 'overtime_shortfall':
      return 'dues.reason.overtime_shortfall';
    case 'door_open_extra':
      return 'dues.reason.door_open_extra';
    default:
      return 'dues.reason.other';
  }
}

/** Whether a reason is about a door left open (shown with a door icon), as in the phone app. */
export function isDoorReason(reason: string): boolean {
  return reason.toLowerCase().includes('door');
}

/**
 * A charge the wallet paid in full stores what it was for as a type; this turns it into the same reason codes
 * outstanding charges use. A type it does not know gets the neutral reason, never a guess.
 */
export function walletChargeReason(type: WalletCharge['referenceType']): string {
  switch (type) {
    case 'door_open':
      return 'door_open_extra';
    case 'overtime':
      return 'overtime_shortfall';
    default:
      return 'other';
  }
}
