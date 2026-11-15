export type DoorStatus = 'open' | 'closed';

/** The person's current booking, as the screen uses it. Read from the server's answer by `parseActiveBooking`. */
export interface ActiveBooking {
  readonly id: string;
  readonly invoiceNumber: string;
  /** For example "active" or "confirmed". A booking still waiting for payment is never an ActiveBooking. */
  readonly status: string;
  readonly scheduledEnd: string;
  /** When the booking really started, or null when it has not started yet. */
  readonly actualStart: string | null;
  readonly durationMinutes: number;
  readonly finalAmountPaise: number;
  /** "wallet" or the card gateway's name. Only for showing. */
  readonly paymentGateway: string;
  readonly stationId: string;
  readonly lockerId: string;
  readonly doorStatus: DoorStatus;
  readonly doorEverOpened: boolean;
  readonly phoneStored: boolean;
  /** When checkout was asked for, or null when it has not been. */
  readonly checkoutRequestedAt: string | null;
  /** The server's free minutes to close the door after checkout, or null when it gave none. */
  readonly doorCloseFreeMinutes: number | null;
  /** How far the server's clock is ahead of this device's, in milliseconds, at the time of reading. */
  readonly serverOffsetMs: number;
}

/** One line of a booking's history: a door opening, a payment, a checkout. */
export interface BookingEvent {
  readonly id: string;
  readonly eventType: string;
  readonly fromStatus: string | null;
  readonly toStatus: string | null;
  readonly triggeredBy: string;
  readonly metadata: Readonly<Record<string, unknown>> | null;
  readonly createdAt: string;
}
