import { serverOffsetMs } from '@/lib/money-flow/overtime/booking-clock';
import { invalidResponse, isRecord, readRequiredPaise, readRequiredText, readWholeNumber } from '@/lib/money-flow/read-helpers';
import type { ActiveBooking, DoorStatus } from './types';

function readDoorStatus(value: unknown): DoorStatus {
  if (value !== 'open' && value !== 'closed') throw invalidResponse();
  return value;
}

function readBoolean(value: unknown): boolean {
  if (typeof value !== 'boolean') throw invalidResponse();
  return value;
}

/** A yes/no the server may leave out (taken as no); anything else that is not yes/no refuses the answer. */
function readOptionalFlag(value: unknown): boolean {
  if (value === undefined || value === null) return false;
  return readBoolean(value);
}

/** Text the server may leave out or empty (taken as nothing); a value that is not text refuses the answer. */
function readOptionalTime(value: unknown): string | null {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string') throw invalidResponse();
  return value;
}

function readOptionalMinutes(value: unknown): number | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) throw invalidResponse();
  return value;
}

/**
 * Reads the server's answer for "my current booking" field by field.
 *
 * - No booking: null.
 * - A booking still waiting for payment: also null. It is not an active booking, and treating it as one would
 *   show a countdown and a door button for a locker nobody has paid for (the phone app does the same).
 * - Anything the screen depends on that is missing or unreadable (the door state above all) refuses the whole
 *   answer instead of guessing, so the screen never shows a wrong door button.
 *
 * `deviceNowMs` is this device's clock now, used to work out the server clock offset.
 */
export function parseActiveBooking(data: unknown, deviceNowMs: number): ActiveBooking | null {
  if (data === null || data === undefined) return null;
  if (!isRecord(data)) throw invalidResponse();

  const status = readRequiredText(data['status']);
  if (status === 'pending') return null;

  const invoiceNumber = data['invoice_number'];
  if (typeof invoiceNumber !== 'string') throw invalidResponse();
  const paymentGateway = data['payment_gateway'];

  return {
    id: readRequiredText(data['id']),
    invoiceNumber,
    status,
    scheduledEnd: readRequiredText(data['scheduled_end']),
    actualStart: readOptionalTime(data['actual_start']),
    durationMinutes: readWholeNumber(data['duration_minutes'], 1),
    finalAmountPaise: readRequiredPaise(data['final_amount_paise']),
    paymentGateway: typeof paymentGateway === 'string' ? paymentGateway : '',
    stationId: readRequiredText(data['station_id']),
    lockerId: readRequiredText(data['locker_id']),
    doorStatus: readDoorStatus(data['door_status']),
    doorEverOpened: readBoolean(data['door_ever_opened']),
    phoneStored: readOptionalFlag(data['phone_stored']),
    checkoutRequestedAt: readOptionalTime(data['checkout_requested_at']),
    doorCloseFreeMinutes: readOptionalMinutes(data['door_close_free_minutes']),
    serverOffsetMs: serverOffsetMs(typeof data['server_time'] === 'string' ? data['server_time'] : null, deviceNowMs),
  };
}
