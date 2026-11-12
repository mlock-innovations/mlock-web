/**
 * Which picture a transaction gets. These are names, not drawings, so this file does not depend on any
 * icon library: the screen maps each name to its icon. A picture shows WHAT the money was for, never how it
 * was paid. The words for a transaction live in transaction-text.ts.
 */
export type TransactionIconKey =
  | 'add'
  | 'refund'
  | 'cashback'
  | 'admin-credit'
  | 'admin-debit'
  | 'charge'
  | 'overtime'
  | 'door-open'
  | 'booking'
  | 'other';

export function walletTransactionIconKey(type: string, referenceType: string | null): TransactionIconKey {
  switch (type) {
    case 'credit_topup':
      return 'add';
    case 'credit_refund':
      return 'refund';
    case 'credit_cashback':
      return 'cashback';
    case 'credit_admin':
      return 'admin-credit';
    case 'debit_admin':
      return 'admin-debit';
    case 'debit_booking_due':
      return 'charge';
    case 'debit_booking':
      if (referenceType === 'overtime') return 'overtime';
      if (referenceType === 'door_open') return 'door-open';
      return 'booking';
    default:
      return 'other';
  }
}
