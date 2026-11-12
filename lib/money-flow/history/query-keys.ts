import { MONEY_QUERY_KEYS } from '../query-keys';

/**
 * Where the wallet ledger is kept once it has been read into its checked form. It sits under the plain
 * "wallet-transactions" name (the phone app's name for the raw answer) but is a different entry, so the two
 * shapes can never be mixed up. "Refresh all money data" still reaches it, because it refreshes everything
 * under that name.
 */
export const TRANSACTIONS_QUERY_KEY = [...MONEY_QUERY_KEYS.walletTransactions, 'parsed'] as const;

/** The same idea for the card and UPI payments. */
export const RAZORPAY_PAYMENTS_QUERY_KEY = [...MONEY_QUERY_KEYS.razorpayPayments, 'parsed'] as const;
