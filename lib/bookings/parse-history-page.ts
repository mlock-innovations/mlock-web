import { invalidResponse, isPaise, isRecord } from '@/lib/money-flow/read-helpers';
import type { HistoryBooking, HistoryPage } from './history-types';

function wholeNumberAtLeast(value: unknown, min: number): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value >= min ? value : null;
}

function nonEmptyText(value: unknown): string | null {
  return typeof value === 'string' && value !== '' ? value : null;
}

/** One row, or null when it lacks what is needed to place it in the list (an id, a status, a start time). */
function parseRow(raw: unknown): HistoryBooking | null {
  if (!isRecord(raw)) return null;
  const id = nonEmptyText(raw['id']);
  const status = nonEmptyText(raw['status']);
  const scheduledStart = nonEmptyText(raw['scheduled_start']);
  if (id === null || status === null || scheduledStart === null) return null;
  return {
    id,
    invoiceNumber: typeof raw['invoice_number'] === 'string' ? raw['invoice_number'] : '',
    status,
    scheduledStart,
    durationMinutes: wholeNumberAtLeast(raw['duration_minutes'], 0),
    amountPaise: isPaise(raw['final_amount_paise']) ? raw['final_amount_paise'] : null,
    paymentGateway: typeof raw['payment_gateway'] === 'string' ? raw['payment_gateway'] : '',
    phoneStored: raw['phone_stored'] === true,
  };
}

/**
 * Reads one page of the history ({ bookings, limit, offset }). The list is for looking at, so one row that cannot be
 * placed is left out and the rest are kept; an answer with no list of bookings at all is refused. The server's
 * order is kept.
 *
 * The limit and offset come from the server's answer when they are sensible numbers, and from what was asked for
 * otherwise, so paging can never lose its place.
 */
export function parseHistoryPage(data: unknown, asked: { readonly limit: number; readonly offset: number }): HistoryPage {
  const rows = isRecord(data) ? data['bookings'] : null;
  if (!isRecord(data) || !Array.isArray(rows)) throw invalidResponse();
  return {
    bookings: rows.flatMap((raw): HistoryBooking[] => {
      const row = parseRow(raw);
      return row === null ? [] : [row];
    }),
    limit: wholeNumberAtLeast(data['limit'], 1) ?? asked.limit,
    offset: wholeNumberAtLeast(data['offset'], 0) ?? asked.offset,
    fetchedCount: rows.length,
  };
}
