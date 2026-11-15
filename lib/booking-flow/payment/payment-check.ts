import { PHONE_MIN_BALANCE_PAISE } from '@/lib/money-flow/constants';
import type { PaymentMethod } from '@/lib/money-flow/types';

export interface PaymentFacts {
  readonly method: PaymentMethod;
  readonly amountPaise: number;
  readonly hasPhone: boolean;
  /** The wallet balance, or null when it could not be read. Null is "not known", never zero. */
  readonly balancePaise: number | null;
}

/**
 * What must be in the wallet to store a phone: Rs. 100, and when the wallet also pays for the booking, that
 * Rs. 100 must still be there after the booking is taken out. Nothing is needed when no phone is going in.
 */
export function phoneRequiredPaise(method: PaymentMethod, amountPaise: number, hasPhone: boolean): number {
  if (!hasPhone) return 0;
  return PHONE_MIN_BALANCE_PAISE + (method === 'wallet' ? amountPaise : 0);
}

export type PayCheck =
  | { readonly kind: 'ok' }
  | { readonly kind: 'balance-unknown' }
  | { readonly kind: 'wallet-short'; readonly balancePaise: number; readonly amountPaise: number }
  | { readonly kind: 'phone-short'; readonly method: PaymentMethod; readonly balancePaise: number; readonly requiredPaise: number };

/**
 * Whether the tap on Pay may go ahead, in the phone app's order. "Not known" is its own answer: telling someone
 * their wallet is short because the request failed would be a false statement about their money. The balance
 * is only needed when the wallet pays or a phone is going in.
 */
export function checkBeforePay(facts: PaymentFacts): PayCheck {
  const { method, amountPaise, hasPhone, balancePaise } = facts;
  const needsBalance = method === 'wallet' || hasPhone;
  if (!needsBalance) return { kind: 'ok' };
  if (balancePaise === null) return { kind: 'balance-unknown' };
  if (method === 'wallet' && balancePaise < amountPaise) return { kind: 'wallet-short', balancePaise, amountPaise };
  const requiredPaise = phoneRequiredPaise(method, amountPaise, hasPhone);
  if (hasPhone && balancePaise < requiredPaise) return { kind: 'phone-short', method, balancePaise, requiredPaise };
  return { kind: 'ok' };
}

export type WalletRow =
  | { readonly kind: 'loading' }
  | { readonly kind: 'unavailable' }
  | { readonly kind: 'enough'; readonly balancePaise: number }
  | { readonly kind: 'short'; readonly balancePaise: number; readonly shortfallPaise: number };

/** What the wallet line says under "MLock Wallet". */
export function walletRow(input: { readonly loading: boolean; readonly balancePaise: number | null; readonly amountPaise: number }): WalletRow {
  const { loading, balancePaise, amountPaise } = input;
  if (loading) return { kind: 'loading' };
  if (balancePaise === null) return { kind: 'unavailable' };
  if (balancePaise >= amountPaise) return { kind: 'enough', balancePaise };
  return { kind: 'short', balancePaise, shortfallPaise: amountPaise - balancePaise };
}

export type PhoneNote =
  | { readonly kind: 'met'; readonly requiredPaise: number }
  | { readonly kind: 'short'; readonly requiredPaise: number; readonly shortfallPaise: number }
  | { readonly kind: 'unknown'; readonly requiredPaise: number };

/** The note about storing a phone, or null when no phone is going in. */
export function phoneNote(facts: PaymentFacts): PhoneNote | null {
  if (!facts.hasPhone) return null;
  const requiredPaise = phoneRequiredPaise(facts.method, facts.amountPaise, true);
  if (facts.balancePaise === null) return { kind: 'unknown', requiredPaise };
  if (facts.balancePaise >= requiredPaise) return { kind: 'met', requiredPaise };
  return { kind: 'short', requiredPaise, shortfallPaise: requiredPaise - facts.balancePaise };
}
