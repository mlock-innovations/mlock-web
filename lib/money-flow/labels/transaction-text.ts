import { localizedKey, plainText } from '@/lib/i18n/localized-text';
import type { LocalizedText } from '@/lib/i18n/localized-text';

/**
 * What a payment is called in the history, ready for any language. A title says WHAT the money was for; how it
 * was paid (UPI, card, wallet) is shown separately as a badge. The wallet list and the detail page both use
 * these, so the two can never disagree. The decisions are the same as the phone app's.
 */
export function transactionTitle(type: string, referenceType: string | null): LocalizedText {
  switch (type) {
    case 'credit_topup':
      return localizedKey('wallet.tx.title.moneyAdded');
    case 'credit_refund':
      return localizedKey('wallet.tx.title.refund');
    case 'credit_cashback':
      return localizedKey('wallet.tx.title.cashback');
    case 'credit_admin':
      return localizedKey('wallet.tx.title.adminCredit');
    case 'debit_admin':
      return localizedKey('wallet.tx.title.adminDeduction');
    case 'debit_booking_due':
      return localizedKey('wallet.tx.title.chargePaid');
    case 'debit_booking':
      if (referenceType === 'overtime') return localizedKey('wallet.tx.title.overtime');
      if (referenceType === 'door_open') return localizedKey('wallet.tx.title.doorOpen');
      return localizedKey('wallet.tx.title.booking');
    default:
      return localizedKey('wallet.tx.title.other');
  }
}

/** One line of explanation for the kinds of wallet debit that need more than their title; otherwise null. */
export function transactionBlurb(type: string, referenceType: string | null): LocalizedText | null {
  if (type !== 'debit_booking') return null;
  if (referenceType === 'overtime') return localizedKey('wallet.tx.blurb.overtime');
  if (referenceType === 'door_open') return localizedKey('wallet.tx.blurb.doorOpen');
  return null;
}

/**
 * The name of how a payment was made. A method we do not know shows the server's own word, capitalised, because
 * that is data and cannot be translated; null when the method is not known at all.
 */
export function paymentMethodText(method: string | null): LocalizedText | null {
  switch ((method ?? '').toLowerCase()) {
    case 'upi':
      return localizedKey('wallet.tx.method.upi');
    case 'card':
      return localizedKey('wallet.tx.method.card');
    case 'netbanking':
      return localizedKey('wallet.tx.method.netBanking');
    case 'wallet':
      return localizedKey('wallet.tx.method.wallet');
    default:
      return method ? plainText(method.replace(/\b\w/g, (letter) => letter.toUpperCase())) : null;
  }
}
