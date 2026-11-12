import type { ChargePayment } from '../history/types';
import type { DuesHistory } from '../dues/types';

/**
 * Finds one payment made towards an outstanding charge and adds the charge's invoice number and
 * reason, which is the shape the history list shows. Only payments are searched: a charge's own id
 * and the wallet-paid charges (ledger rows with their own links) never match.
 */
export function findChargePayment(history: DuesHistory, paymentId: string): ChargePayment | null {
  for (const due of history.dues) {
    for (const payment of due.payments) {
      if (payment.id === paymentId) {
        return {
          id: payment.id,
          amountPaise: payment.amountPaise,
          paymentMethod: payment.paymentMethod,
          razorpayPaymentId: payment.razorpayPaymentId,
          createdAt: payment.createdAt,
          invoiceNumber: due.invoiceNumber,
          reason: due.reason,
        };
      }
    }
  }
  return null;
}
