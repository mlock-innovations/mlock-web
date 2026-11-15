export interface CheckoutPrefill {
  readonly name?: string;
  readonly email?: string;
  readonly contact?: string;
}

/** What the payment window needs to know. The shop key is added separately. */
export interface CheckoutRequest {
  readonly orderId: string;
  readonly amountPaise: number;
  readonly description: string;
  readonly prefill?: CheckoutPrefill;
}

/** How the payment window ended. */
export type CheckoutResult =
  | { readonly status: 'paid'; readonly paymentId: string | null }
  | { readonly status: 'cancelled' }
  | { readonly status: 'failed'; readonly description: string | null };
