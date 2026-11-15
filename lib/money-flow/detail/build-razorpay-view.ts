import { localizedKey, plainText } from '@/lib/i18n/localized-text';
import type { LocalizedText } from '@/lib/i18n/localized-text';
import { formatPaise } from '../format-paise';
import type { RazorpayPayment } from '../history/types';
import { paymentMethodText } from '../labels/transaction-text';
import { dateRow, plainRow, shortId, statusRow, textRow, titleCase } from './view-helpers';
import type { DetailRow, DetailView } from './view-types';

/**
 * The category badge, as on the phone: a captured payment is named after how it was paid, a failed one is
 * "Failed", and anything still in progress is just "Razorpay".
 */
function categoryKey(status: string, method: string | null): string {
  if (status === 'failed') return 'detail.category.failed';
  if (status !== 'captured') return 'detail.category.razorpay';
  switch ((method ?? '').toLowerCase()) {
    case 'upi':
      return 'detail.category.upi';
    case 'card':
      return 'detail.category.card';
    case 'netbanking':
      return 'detail.category.netBanking';
    default:
      return 'detail.category.razorpay';
  }
}

/** The words for a payment's status. One we do not know is shown as readable text, never as a raw code. */
function statusText(status: string): LocalizedText {
  switch (status) {
    case 'captured':
      return localizedKey('detail.status.captured');
    case 'failed':
      return localizedKey('wallet.tx.status.failed');
    case 'created':
      return localizedKey('wallet.tx.status.pending');
    case 'authorized':
      return localizedKey('wallet.tx.status.authorized');
    case 'refunded':
      return localizedKey('wallet.tx.status.refunded');
    default:
      return plainText(titleCase(status));
  }
}

/** Turns one card/UPI/net-banking payment into everything the detail screen draws. */
export function buildRazorpayView(payment: RazorpayPayment): DetailView {
  const captured = payment.status === 'captured';

  const infoRows: DetailRow[] = [
    plainRow('paymentId', localizedKey('detail.row.paymentId'), shortId(payment.id, 8)),
    plainRow('bookingId', localizedKey('detail.row.bookingId'), shortId(payment.bookingId, 8)),
    plainRow('amount', localizedKey('detail.row.amount'), formatPaise(payment.amountPaise)),
    textRow(
      'method',
      localizedKey('detail.row.method'),
      paymentMethodText(payment.paymentMethod) ?? localizedKey('detail.unknown'),
    ),
  ];
  if (payment.razorpayPaymentId !== null && payment.razorpayPaymentId !== '') {
    infoRows.push(plainRow('razorpayRef', localizedKey('detail.row.razorpayRef'), payment.razorpayPaymentId));
  }

  const dateRows: DetailRow[] = [
    dateRow('created', localizedKey('detail.row.created'), payment.createdAt, 'longDate'),
    dateRow('time', localizedKey('detail.row.time'), payment.createdAt, 'time'),
  ];
  if (payment.capturedAt !== null) {
    dateRows.push(dateRow('capturedAt', localizedKey('detail.row.capturedAt'), payment.capturedAt, 'dateTime'));
  }

  return {
    hero: {
      iconKey: 'booking',
      tone: 'red',
      direction: 'out',
      amountPaise: payment.amountPaise,
      label: localizedKey('wallet.tx.title.booking'),
      iso: payment.createdAt,
      badge: localizedKey(categoryKey(payment.status, payment.paymentMethod)),
    },
    sections: [
      { id: 'info', title: localizedKey('detail.section.paymentInfo'), rows: infoRows },
      { id: 'dateTime', title: localizedKey('detail.section.dateTime'), rows: dateRows },
      {
        id: 'status',
        title: localizedKey('detail.section.status'),
        rows: [
          statusRow(
            'status',
            localizedKey('detail.row.status'),
            statusText(payment.status),
            localizedKey(captured ? 'detail.note.paymentReceived' : 'detail.note.paymentNotCompleted'),
            captured ? 'ok' : 'failed',
          ),
          plainRow('gateway', localizedKey('detail.row.gateway'), 'Razorpay'),
        ],
      },
    ],
  };
}
