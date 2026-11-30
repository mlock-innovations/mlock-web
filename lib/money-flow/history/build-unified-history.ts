import type { DuesHistory } from '../dues/types';
import type { HistoryItem, RazorpayPayment, WalletTransaction } from './types';

export interface HistorySources {
  /** Every ledger line loaded so far, across all pages. */
  readonly walletTransactions: readonly WalletTransaction[];
  readonly razorpayPayments: readonly RazorpayPayment[];
  /** Null until it has loaded. */
  readonly duesHistory: DuesHistory | null;
}

/** A time in milliseconds to sort by; a time we cannot read sorts as the oldest instead of breaking the sort. */
function sortTimeOf(iso: string): number {
  const time = new Date(iso).getTime();
  return Number.isNaN(time) ? 0 : time;
}

/**
 * Puts the three kinds of payment into one list, newest first, as the phone app does:
 * - wallet ledger lines (these already include outstanding charges paid from the wallet),
 * - bookings paid by card or UPI,
 * - outstanding charges paid by card or UPI (wallet-paid ones are already in the ledger, so only Razorpay ones are added).
 */
export function buildUnifiedHistory(sources: HistorySources): HistoryItem[] {
  const walletItems = sources.walletTransactions.map(
    (data): HistoryItem => ({ source: 'wallet', data, sortTime: sortTimeOf(data.createdAt) }),
  );

  const razorpayItems = sources.razorpayPayments.map(
    (data): HistoryItem => ({ source: 'razorpay', data, sortTime: sortTimeOf(data.createdAt) }),
  );

  const chargeItems = (sources.duesHistory?.dues ?? []).flatMap((due) =>
    due.payments
      .filter((payment) => payment.paymentMethod === 'razorpay')
      .map(
        (payment): HistoryItem => ({
          source: 'charge',
          data: {
            id: payment.id,
            amountPaise: payment.amountPaise,
            paymentMethod: payment.paymentMethod,
            razorpayPaymentId: payment.razorpayPaymentId,
            createdAt: payment.createdAt,
            invoiceNumber: due.invoiceNumber,
            reason: due.reason,
          },
          sortTime: sortTimeOf(payment.createdAt),
        }),
      ),
  );

  return [...walletItems, ...razorpayItems, ...chargeItems].sort((a, b) => b.sortTime - a.sortTime);
}
