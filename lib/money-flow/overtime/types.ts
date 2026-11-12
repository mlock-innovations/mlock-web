/** What the server says when a checkout needs an overtime payment first. */
export interface OvertimeRequired {
  /** What the person owes for the time beyond their booking, in paise. Always a whole number above zero. */
  readonly overtimeAmountPaise: number;
}

/** The order for paying overtime by card or UPI. */
export interface OvertimeOrder {
  readonly razorpayOrderId: string;
  readonly amountPaise: number;
}
