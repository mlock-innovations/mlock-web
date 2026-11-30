import { localizedKey, plainText } from '@/lib/i18n/localized-text';
import type { LocalizedText } from '@/lib/i18n/localized-text';
import { formatPaise } from '../format-paise';
import type { ChargePayment } from '../history/types';
import { chargeReasonKey } from '../labels/charge-reason';
import { dateRow, plainRow, textRow } from './view-helpers';
import type { DetailRow, DetailView } from './view-types';

/** How the charge was paid. As on the phone, anything that is not Razorpay is shown as the MLock wallet. */
function paidViaText(method: ChargePayment['paymentMethod']): LocalizedText {
  return method === 'razorpay' ? plainText('Razorpay') : localizedKey('detail.paidVia.wallet');
}

/** Turns one paid outstanding charge into everything the detail screen draws. */
export function buildChargeView(charge: ChargePayment): DetailView {
  const reason = localizedKey(chargeReasonKey(charge.reason));

  const infoRows: DetailRow[] = [
    textRow('chargeFor', localizedKey('detail.row.chargeFor'), reason),
    plainRow('booking', localizedKey('detail.row.booking'), charge.invoiceNumber),
    plainRow('amount', localizedKey('detail.row.amount'), formatPaise(charge.amountPaise)),
    textRow('paidVia', localizedKey('detail.row.paidVia'), paidViaText(charge.paymentMethod)),
  ];
  if (charge.razorpayPaymentId !== null && charge.razorpayPaymentId !== '') {
    infoRows.push(plainRow('razorpayRef', localizedKey('detail.row.razorpayRef'), charge.razorpayPaymentId));
  }

  return {
    hero: {
      iconKey: 'charge',
      tone: 'red',
      direction: 'out',
      amountPaise: charge.amountPaise,
      label: localizedKey('wallet.tx.title.chargePaid'),
      iso: charge.createdAt,
      badge: reason,
    },
    sections: [
      { id: 'info', title: localizedKey('detail.section.chargeInfo'), rows: infoRows },
      {
        id: 'dateTime',
        title: localizedKey('detail.section.dateTime'),
        rows: [
          dateRow('paid', localizedKey('detail.row.paid'), charge.createdAt, 'longDate'),
          dateRow('time', localizedKey('detail.row.time'), charge.createdAt, 'time'),
        ],
      },
    ],
  };
}
