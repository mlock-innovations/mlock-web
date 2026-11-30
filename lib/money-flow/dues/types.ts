export type DueStatus = 'pending' | 'cleared' | 'waived';

export interface DuePayment {
  readonly id: string;
  readonly amountPaise: number;
  readonly paymentMethod: 'wallet' | 'razorpay' | 'other';
  /** Razorpay's own id for the payment; null for a wallet payment. */
  readonly razorpayPaymentId: string | null;
  readonly createdAt: string;
}

/** An outstanding charge: something owed after a booking that the wallet could not cover. */
export interface Due {
  readonly id: string;
  readonly bookingId: string;
  readonly invoiceNumber: string;
  readonly totalDuePaise: number;
  readonly amountPaidPaise: number;
  readonly reason: string;
  readonly status: DueStatus;
  readonly createdAt: string;
  readonly clearedAt: string | null;
  readonly payments: readonly DuePayment[];
}

/** A charge the wallet paid in full at the time, so it never became outstanding. */
export interface WalletCharge {
  readonly id: string;
  readonly bookingId: string;
  readonly invoiceNumber: string | null;
  readonly amountPaise: number;
  readonly referenceType: 'door_open' | 'overtime' | 'other';
  readonly createdAt: string;
}

export interface DuesHistory {
  readonly dues: readonly Due[];
  /** What is owed in total across every pending charge, worked out by the server. */
  readonly pendingTotalPaise: number;
  readonly walletCharges: readonly WalletCharge[];
}

/** A Razorpay order the server made to pay one outstanding charge. */
export interface DueOrder {
  readonly razorpayOrderId: string;
  readonly amountPaise: number;
  readonly dueId: string;
}
