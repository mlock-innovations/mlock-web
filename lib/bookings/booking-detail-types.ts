import type { BookingEvent } from './types';

/** One booking as its detail page shows it. Read from the server's answer by `parseBookingDetail`. */
export interface BookingDetail {
  readonly id: string;
  readonly invoiceNumber: string;
  /** For example "completed" or "cancelled". Only shown and compared with, never used for a decision about money. */
  readonly status: string;
  readonly scheduledStart: string | null;
  readonly scheduledEnd: string | null;
  readonly actualStart: string | null;
  readonly actualEnd: string | null;
  readonly createdAt: string | null;
  readonly durationMinutes: number | null;
  readonly amountPaise: number;
  readonly discountPaise: number;
  readonly finalAmountPaise: number;
  readonly walletAmountPaise: number;
  readonly paymentGateway: string;
  readonly stationId: string;
  readonly lockerId: string;
  readonly cancellationReason: string | null;
  readonly cancelledBy: string | null;
  readonly phoneStored: boolean;
}

export interface BookingDetailData {
  readonly booking: BookingDetail;
  readonly events: readonly BookingEvent[];
}
