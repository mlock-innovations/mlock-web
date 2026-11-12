import type { PaymentMethod } from './types';

/** What the person chose, before it is turned into a request. */
export interface BookingRequest {
  readonly lockerId: string;
  readonly stationId: string;
  readonly durationMinutes: number;
  readonly paymentMethod: PaymentMethod;
  readonly couponCode: string | null;
  readonly hasPhone: boolean;
}

/** What the server answers once a booking exists, flattened to what the web needs. */
export interface CreatedBooking {
  readonly booking: {
    readonly id: string;
    readonly invoice_number: string;
    readonly status: string;
  };
  /** The Razorpay order to pay, or null for a wallet booking. */
  readonly razorpayOrderId: string | null;
  /** The price the server worked out, in paise. This is the amount to charge, never the one shown earlier. */
  readonly totalPaise: number;
}
