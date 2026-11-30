import { MONEY_QUERY_KEYS } from '../query-keys';

/**
 * Where the wallet balance is kept once it has been read into its checked form. Older pages keep the answer as
 * the server sent it under the plain "wallet-balance" name; this key sits under that name but is a different
 * entry, so the two shapes can never be mixed up. "Refresh all money data" still reaches it, because it
 * refreshes everything under "wallet-balance".
 */
export const WALLET_BALANCE_QUERY_KEY = [...MONEY_QUERY_KEYS.walletBalance, 'parsed'] as const;
