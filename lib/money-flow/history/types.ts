/** One line of the wallet ledger: money in or out of the wallet. */
export interface WalletTransaction {
  readonly id: string;
  /** For example credit_topup or debit_booking. Kept as text, so a new kind never breaks the list. */
  readonly type: string;
  readonly amountPaise: number;
  readonly balanceAfterPaise: number;
  readonly description: string | null;
  readonly referenceType: string | null;
  readonly createdAt: string;
}

/** One page of the wallet ledger. */
export interface TransactionsPage {
  readonly transactions: readonly WalletTransaction[];
  readonly total: number;
  readonly page: number;
  readonly limit: number;
}

/** A booking paid by card or UPI. It never touched the wallet, so it is not in the ledger. */
export interface RazorpayPayment {
  readonly id: string;
  readonly bookingId: string;
  readonly amountPaise: number;
  readonly status: string;
  readonly paymentMethod: string | null;
  readonly razorpayPaymentId: string | null;
  readonly capturedAt: string | null;
  readonly createdAt: string;
}

/** An outstanding charge paid by card or UPI, with the charge's own details. */
export interface ChargePayment {
  readonly id: string;
  readonly amountPaise: number;
  readonly paymentMethod: 'wallet' | 'razorpay' | 'other';
  readonly razorpayPaymentId: string | null;
  readonly createdAt: string;
  readonly invoiceNumber: string;
  readonly reason: string;
}

/** One row of the combined history. `sortTime` is the time in milliseconds, used to put newest first. */
export type HistoryItem =
  | { readonly source: 'wallet'; readonly data: WalletTransaction; readonly sortTime: number }
  | { readonly source: 'razorpay'; readonly data: RazorpayPayment; readonly sortTime: number }
  | { readonly source: 'charge'; readonly data: ChargePayment; readonly sortTime: number };
