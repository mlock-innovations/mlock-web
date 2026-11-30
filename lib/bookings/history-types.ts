/** One past (or current) booking as the history list shows it. */
export interface HistoryBooking {
  readonly id: string;
  readonly invoiceNumber: string;
  readonly status: string;
  /** When the booking was due to start; the list is grouped by this day. */
  readonly scheduledStart: string;
  /** null when the server's number could not be read: the row then shows no length instead of a wrong one. */
  readonly durationMinutes: number | null;
  /** null when the server's amount could not be read: the row then shows no amount instead of a wrong one. */
  readonly amountPaise: number | null;
  readonly paymentGateway: string;
  readonly phoneStored: boolean;
}

/** One page of the history. */
export interface HistoryPage {
  readonly bookings: readonly HistoryBooking[];
  readonly limit: number;
  readonly offset: number;
  /** How many rows the server sent, including any that could not be read. Paging goes by this, not by bookings.length. */
  readonly fetchedCount: number;
}
