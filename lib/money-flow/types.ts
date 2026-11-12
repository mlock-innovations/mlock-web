/** How a booking or an outstanding charge is paid. */
export type PaymentMethod = 'wallet' | 'razorpay';

/** Every successful answer from the backend has this shape. */
export interface ApiEnvelope<T> {
  readonly success: true;
  readonly data: T;
}
