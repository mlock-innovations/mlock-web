import { isPaise } from '@/lib/money-flow/read-helpers';
import type { BookingEvent } from './types';

export interface ReceiptTotals {
  readonly overtimePaise: number;
  readonly totalPaise: number;
}

/**
 * The receipt numbers. Overtime appears only when an overtime payment event really exists (it was paid); an
 * overtime amount still building up is never shown as a charge. The first such event is used, as in the phone
 * app. An amount that is not a whole number of paise is ignored rather than guessed.
 */
export function receiptTotals(finalAmountPaise: number, events: readonly BookingEvent[]): ReceiptTotals {
  const paid = events.find((event) => event.eventType === 'overtime_payment_succeeded');
  const amount = paid?.metadata?.['amount_paise'];
  const overtimePaise = isPaise(amount) ? amount : 0;
  return { overtimePaise, totalPaise: finalAmountPaise + overtimePaise };
}

/** "medium" becomes "Medium"; an empty size gives null (the screen then shows a dash). */
export function lockerSizeLabel(size: string): string | null {
  return size === '' ? null : size.charAt(0).toUpperCase() + size.slice(1);
}

/** Street, area and city on one line, skipping any that are empty. */
export function stationAddress(station: { readonly addressLine1: string; readonly area: string; readonly city: string }): string {
  return [station.addressLine1, station.area, station.city].filter((part) => part !== '').join(', ');
}

/** Wallet only for the wallet gateway; every other gateway is shown as Razorpay, as the phone app does. */
export function paymentMethodOf(gateway: string): 'wallet' | 'razorpay' {
  return gateway === 'wallet' ? 'wallet' : 'razorpay';
}
