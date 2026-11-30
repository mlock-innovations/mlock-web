import type { PhoneBalanceState } from './eligibility';

export type WalletBand =
  | { readonly kind: 'loading' }
  | { readonly kind: 'unavailable' }
  | { readonly kind: 'enough'; readonly balancePaise: number }
  | { readonly kind: 'short'; readonly balancePaise: number; readonly shortfallPaise: number };

/**
 * What the wallet strip on the phone-storage page shows. While the balance is being fetched it is "loading",
 * even if an older balance is known. A balance that could not be read is "unavailable", never "short".
 */
export function walletBand(fetching: boolean, balance: PhoneBalanceState): WalletBand {
  if (fetching) return { kind: 'loading' };
  if (balance.kind === 'unknown') return { kind: 'unavailable' };
  return balance;
}
