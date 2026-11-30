import { PHONE_MIN_BALANCE_PAISE } from '../constants';

export type PhoneBalanceState =
  | { readonly kind: 'unknown' }
  | { readonly kind: 'enough'; readonly balancePaise: number }
  | { readonly kind: 'short'; readonly balancePaise: number; readonly shortfallPaise: number };

/**
 * Where the wallet stands against the Rs. 100 minimum for storing a phone (the server enforces the same rule).
 * A balance that could not be loaded is "unknown", never zero: telling a person with real money that they are
 * short would be a false statement about their money.
 */
export function phoneBalanceState(balancePaise: number | null): PhoneBalanceState {
  if (balancePaise === null) return { kind: 'unknown' };
  if (balancePaise >= PHONE_MIN_BALANCE_PAISE) return { kind: 'enough', balancePaise };
  return { kind: 'short', balancePaise, shortfallPaise: PHONE_MIN_BALANCE_PAISE - balancePaise };
}
