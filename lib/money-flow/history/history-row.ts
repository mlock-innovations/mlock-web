import { joinedText, localizedKey, plainText } from '@/lib/i18n/localized-text';
import type { LocalizedText } from '@/lib/i18n/localized-text';
import { chargeReasonKey } from '../labels/charge-reason';
import { paymentMethodText, transactionTitle } from '../labels/transaction-text';
import { walletTransactionIconKey } from '../labels/transaction-labels';
import type { TransactionIconKey } from '../labels/transaction-labels';
import { historyItemKey } from './group-by-day';
import type { HistoryItem } from './types';

/**
 * Everything a screen needs to draw one history row, with no screen code and no language in it. The words are
 * LocalizedText, which the screen turns into the person's language, and the time is passed on exactly as it came,
 * so the screen writes it in the person's language too.
 */
export interface HistoryRowView {
  readonly key: string;
  readonly title: LocalizedText;
  readonly iconKey: TransactionIconKey;
  /** The time as the server sent it (ISO). */
  readonly createdAt: string;
  readonly subtitle: LocalizedText | null;
  readonly badge: { readonly kind: 'wallet' | 'razorpay'; readonly label: LocalizedText };
  /** in: money came into the wallet. out: money went out. */
  readonly direction: 'in' | 'out';
  readonly amountPaise: number;
  readonly trailing:
    | { readonly kind: 'balance'; readonly balancePaise: number }
    | { readonly kind: 'status'; readonly text: LocalizedText; readonly failed: boolean };
}

const RAZORPAY = plainText('Razorpay');
const SUCCESS = localizedKey('wallet.tx.status.success');

/** "UPI · Razorpay", or just "Razorpay" when the method is not known. */
function razorpayBadge(method: string | null): LocalizedText {
  const methodText = paymentMethodText(method);
  return joinedText(methodText === null ? [RAZORPAY] : [methodText, RAZORPAY]);
}

/** Words for a Razorpay payment's status. One we do not know is shown exactly as the server sent it. */
function razorpayStatusText(status: string): LocalizedText {
  switch (status) {
    case 'captured':
      return SUCCESS;
    case 'failed':
      return localizedKey('wallet.tx.status.failed');
    case 'created':
      return localizedKey('wallet.tx.status.pending');
    case 'authorized':
      return localizedKey('wallet.tx.status.authorized');
    case 'refunded':
      return localizedKey('wallet.tx.status.refunded');
    default:
      return plainText(status);
  }
}

/** Works out how one history item is shown: its title, picture, words, and which way the money went. */
export function describeHistoryItem(item: HistoryItem): HistoryRowView {
  const key = historyItemKey(item);

  if (item.source === 'wallet') {
    const tx = item.data;
    return {
      key,
      title: transactionTitle(tx.type, tx.referenceType),
      iconKey: walletTransactionIconKey(tx.type, tx.referenceType),
      createdAt: tx.createdAt,
      subtitle: tx.description ? plainText(tx.description) : null,
      badge: { kind: 'wallet', label: localizedKey('wallet.tx.method.wallet') },
      direction: tx.type.startsWith('credit_') ? 'in' : 'out',
      amountPaise: tx.amountPaise,
      trailing: { kind: 'balance', balancePaise: tx.balanceAfterPaise },
    };
  }

  if (item.source === 'charge') {
    const charge = item.data;
    return {
      key,
      title: localizedKey('wallet.tx.title.chargePaid'),
      iconKey: 'charge',
      createdAt: charge.createdAt,
      subtitle: joinedText([localizedKey(chargeReasonKey(charge.reason)), plainText(charge.invoiceNumber)]),
      badge: { kind: 'razorpay', label: razorpayBadge(null) },
      direction: 'out',
      amountPaise: charge.amountPaise,
      trailing: { kind: 'status', text: SUCCESS, failed: false },
    };
  }

  const payment = item.data;
  return {
    key,
    title: localizedKey('wallet.tx.title.booking'),
    iconKey: 'booking',
    createdAt: payment.createdAt,
    subtitle: payment.bookingId
      ? localizedKey('wallet.tx.bookingRef', { id: payment.bookingId.slice(-8).toUpperCase() })
      : null,
    badge: { kind: 'razorpay', label: razorpayBadge(payment.paymentMethod) },
    direction: 'out',
    amountPaise: payment.amountPaise,
    trailing: { kind: 'status', text: razorpayStatusText(payment.status), failed: payment.status === 'failed' },
  };
}
