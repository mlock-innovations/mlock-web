import type { ChargePayment, RazorpayPayment, WalletTransaction } from '../history/types';

/** One line of the wallet ledger with everything the detail page shows (the list leaves two of these out). */
export interface WalletTransactionDetail extends WalletTransaction {
  readonly walletId: string;
  /** What the money was for, for example a booking id; null when the server has none. */
  readonly referenceId: string | null;
}

/** Which kind of payment a history row was. It is carried in the link, so the page knows where to look. */
export type DetailSource = 'wallet' | 'razorpay' | 'charge';

/** One payment, found and read, of any of the three kinds. */
export type TransactionDetail =
  | { readonly source: 'wallet'; readonly data: WalletTransactionDetail }
  | { readonly source: 'razorpay'; readonly data: RazorpayPayment }
  | { readonly source: 'charge'; readonly data: ChargePayment };
