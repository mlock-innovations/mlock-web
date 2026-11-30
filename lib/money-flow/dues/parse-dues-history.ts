import {
  invalidResponse,
  isRecord,
  readNullableText,
  readRequiredPaise,
  readRequiredText,
  readText,
} from '../read-helpers';
import type { Due, DuePayment, DueStatus, DuesHistory, WalletCharge } from './types';

const STATUSES: readonly string[] = ['pending', 'cleared', 'waived'];

function parsePayment(raw: unknown): DuePayment {
  if (!isRecord(raw)) throw invalidResponse();
  const method = raw['payment_method'];
  return {
    id: readRequiredText(raw['id']),
    amountPaise: readRequiredPaise(raw['amount_paise']),
    paymentMethod: method === 'wallet' || method === 'razorpay' ? method : 'other',
    razorpayPaymentId: readNullableText(raw['razorpay_payment_id']),
    createdAt: readRequiredText(raw['created_at']),
  };
}

function parseDue(raw: unknown): Due {
  if (!isRecord(raw)) throw invalidResponse();
  const status = raw['status'];
  if (typeof status !== 'string' || !STATUSES.includes(status)) throw invalidResponse();
  const payments = raw['payments'];
  return {
    id: readRequiredText(raw['id']),
    bookingId: readText(raw['booking_id']),
    invoiceNumber: readText(raw['invoice_number']),
    totalDuePaise: readRequiredPaise(raw['total_due_paise']),
    amountPaidPaise: readRequiredPaise(raw['amount_paid_paise']),
    reason: readText(raw['reason']),
    status: status as DueStatus,
    createdAt: readRequiredText(raw['created_at']),
    clearedAt: readNullableText(raw['cleared_at']),
    payments: Array.isArray(payments) ? payments.map(parsePayment) : [],
  };
}

function parseWalletCharge(raw: unknown): WalletCharge {
  if (!isRecord(raw)) throw invalidResponse();
  const reference = raw['reference_type'];
  return {
    id: readRequiredText(raw['id']),
    bookingId: readText(raw['booking_id']),
    invoiceNumber: readNullableText(raw['invoice_number']),
    amountPaise: readRequiredPaise(raw['amount_paise']),
    referenceType: reference === 'door_open' || reference === 'overtime' ? reference : 'other',
    createdAt: readRequiredText(raw['created_at']),
  };
}

/**
 * Reads the outstanding-charges answer. Anything wrong in the money fields refuses the whole answer, so
 * a wrong total or a hidden charge is never shown; the screen shows "try again" instead. Words that are only
 * for showing (invoice number, reason) fall back to empty text.
 */
export function parseDuesHistory(data: unknown): DuesHistory {
  const root = isRecord(data) ? data : null;
  const dues = root?.['dues'];
  if (!Array.isArray(dues)) throw invalidResponse();

  const charges = root?.['wallet_charges'];
  if (charges !== undefined && charges !== null && !Array.isArray(charges)) throw invalidResponse();

  return {
    dues: dues.map(parseDue),
    pendingTotalPaise: readRequiredPaise(root?.['pending_total_paise']),
    walletCharges: Array.isArray(charges) ? charges.map(parseWalletCharge) : [],
  };
}
