import type { CreatedBooking } from './booking-types';
import { invalidResponse, isRecord } from './read-helpers';

/** Checks the booking answer field by field before anything is done with it. */
export function parseCreatedBooking(data: unknown): CreatedBooking {
  const root = isRecord(data) ? data : null;
  const booking = root && isRecord(root['booking']) ? root['booking'] : null;
  const breakdown = root && isRecord(root['priceBreakdown']) ? root['priceBreakdown'] : null;

  const id = booking?.['id'];
  const invoiceNumber = booking?.['invoice_number'];
  const status = booking?.['status'];
  const totalPaise = breakdown?.['total_paise'];
  const order = root?.['razorpayOrderId'];

  if (typeof id !== 'string' || id === '') throw invalidResponse();
  if (typeof invoiceNumber !== 'string') throw invalidResponse();
  if (typeof status !== 'string') throw invalidResponse();
  if (typeof totalPaise !== 'number' || !Number.isInteger(totalPaise) || totalPaise < 0) throw invalidResponse();
  if (order !== null && order !== undefined && typeof order !== 'string') throw invalidResponse();

  return {
    booking: { id, invoice_number: invoiceNumber, status },
    razorpayOrderId: typeof order === 'string' && order !== '' ? order : null,
    totalPaise,
  };
}
