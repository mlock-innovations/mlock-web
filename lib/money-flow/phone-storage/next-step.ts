import type { PhoneBalanceState } from './eligibility';
import type { PinStatus } from './pin-status';

export type PhoneStorageStep =
  /** "Yes" cannot go ahead yet: the balance is short or not known. */
  | { readonly kind: 'blocked-balance' }
  /** "Yes" cannot go ahead yet: the PIN status is not known. The screen offers to retry. */
  | { readonly kind: 'blocked-pin-unknown' }
  /** Carry on to choosing the length of time. */
  | { readonly kind: 'duration'; readonly hasPhone: boolean }
  /** The person must create or change their PIN first, then carry on to the length of time with a phone. */
  | { readonly kind: 'pin-setup'; readonly mode: 'create' | 'change' };

/** "No, not this time": always carries on, with no phone. */
export function noPhoneStep(): PhoneStorageStep {
  return { kind: 'duration', hasPhone: false };
}

/**
 * "Yes, I'm storing a phone". Needs enough money in the wallet and a usable PIN. A real PIN goes straight on;
 * a missing PIN is created and a temporary one is changed first. A PIN status that is not known is a block, not
 * "no PIN": the phone app sends that person to create a new PIN, which is wrong for someone who already has one.
 */
export function yesPhoneStep(balance: PhoneBalanceState, pinStatus: PinStatus | null): PhoneStorageStep {
  if (balance.kind !== 'enough') return { kind: 'blocked-balance' };
  if (pinStatus === null) return { kind: 'blocked-pin-unknown' };
  if (pinStatus.hasPin && !pinStatus.isTemporary) return { kind: 'duration', hasPhone: true };
  return { kind: 'pin-setup', mode: pinStatus.hasPin ? 'change' : 'create' };
}
