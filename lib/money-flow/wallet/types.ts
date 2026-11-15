/** The wallet, as the web uses it (camelCase). The server's snake_case is read once, in parse-balance.ts. */
export interface WalletBalance {
  readonly balancePaise: number;
  readonly isLocked: boolean;
  readonly updatedAt: string | null;
}

/** A Razorpay order the server made for a top-up. */
export interface TopupOrder {
  readonly razorpayOrderId: string;
  readonly amountPaise: number;
}
