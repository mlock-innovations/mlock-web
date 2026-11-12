import { invalidResponse, isPaise, isRecord, readNullableText, readRequiredPaise, readRequiredText, readText } from '@/lib/money-flow/read-helpers';
import type { BookingDetailData } from './booking-detail-types';
import { parseBookingEvents } from './parse-booking-events';

/** A time we only show: the text when it reads as a real time, otherwise nothing (never "Invalid Date"). */
function timeOrNull(value: unknown): string | null {
  return typeof value === 'string' && Number.isFinite(Date.parse(value)) ? value : null;
}

/** An amount the server leaves out when it was not used. Missing is 0; present but not real money refuses the answer. */
function optionalPaise(value: unknown): number {
  if (value === undefined || value === null) return 0;
  if (!isPaise(value)) throw invalidResponse();
  return value;
}

function minutesOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : null;
}

/**
 * Reads the server's answer for one booking ({ booking, events }). Money is read strictly: a locker charge or
 * final amount that is not a whole number of paise refuses the whole answer, so a wrong amount is never shown.
 * Details that are only shown are read gently: missing or unreadable ones are empty.
 */
export function parseBookingDetail(data: unknown): BookingDetailData {
  if (!isRecord(data)) throw invalidResponse();
  const raw = data['booking'];
  if (!isRecord(raw)) throw invalidResponse();
  const events = parseBookingEvents(data);
  return {
    booking: {
      id: readRequiredText(raw['id']),
      invoiceNumber: readText(raw['invoice_number']),
      status: readText(raw['status']),
      scheduledStart: timeOrNull(raw['scheduled_start']),
      scheduledEnd: timeOrNull(raw['scheduled_end']),
      actualStart: timeOrNull(raw['actual_start']),
      actualEnd: timeOrNull(raw['actual_end']),
      createdAt: timeOrNull(raw['created_at']),
      durationMinutes: minutesOrNull(raw['duration_minutes']),
      amountPaise: readRequiredPaise(raw['amount_paise']),
      discountPaise: optionalPaise(raw['discount_paise']),
      finalAmountPaise: readRequiredPaise(raw['final_amount_paise']),
      walletAmountPaise: optionalPaise(raw['wallet_amount_paise']),
      paymentGateway: readText(raw['payment_gateway']),
      stationId: readText(raw['station_id']),
      lockerId: readText(raw['locker_id']),
      cancellationReason: readNullableText(raw['cancellation_reason']),
      cancelledBy: readNullableText(raw['cancelled_by']),
      phoneStored: raw['phone_stored'] === true,
    },
    events,
  };
}
