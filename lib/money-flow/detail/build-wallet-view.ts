import { localizedKey, plainText } from '@/lib/i18n/localized-text';
import type { LocalizedText } from '@/lib/i18n/localized-text';
import { walletTransactionIconKey } from '../labels/transaction-labels';
import { transactionTitle } from '../labels/transaction-text';
import { formatPaise } from '../format-paise';
import type { WalletTransactionDetail } from './types';
import { dateRow, plainRow, shortId, signedAmount, statusRow, textRow, titleCase } from './view-helpers';
import type { DetailRow, DetailTone, DetailView } from './view-types';

interface WalletKind {
  readonly tone: DetailTone;
  readonly categoryKey: string;
}

/** The colour and category of each kind of wallet line, the same as the phone app. A kind it does not know is neutral. */
function walletKind(type: string): WalletKind {
  switch (type) {
    case 'credit_topup':
      return { tone: 'green', categoryKey: 'detail.category.topup' };
    case 'credit_refund':
      return { tone: 'blue', categoryKey: 'detail.category.refund' };
    case 'credit_cashback':
      return { tone: 'purple', categoryKey: 'detail.category.cashback' };
    case 'credit_admin':
      return { tone: 'cyan', categoryKey: 'detail.category.admin' };
    case 'debit_admin':
      return { tone: 'red', categoryKey: 'detail.category.admin' };
    case 'debit_booking':
      return { tone: 'red', categoryKey: 'detail.category.booking' };
    case 'debit_booking_due':
      return { tone: 'red', categoryKey: 'detail.category.outstandingCharge' };
    default:
      return { tone: 'slate', categoryKey: 'detail.category.other' };
  }
}

function descriptionText(description: string | null): LocalizedText {
  return description === null || description === '' ? localizedKey('detail.noDescription') : plainText(description);
}

/** Turns one wallet ledger line into everything the detail screen draws. */
export function buildWalletView(tx: WalletTransactionDetail): DetailView {
  const direction = tx.type.startsWith('credit_') ? 'in' : 'out';
  const { tone, categoryKey } = walletKind(tx.type);
  const category = localizedKey(categoryKey);
  // The ledger stores the balance AFTER the line, so the balance before is worked backwards.
  const balanceBeforePaise = direction === 'in' ? tx.balanceAfterPaise - tx.amountPaise : tx.balanceAfterPaise + tx.amountPaise;

  const infoRows: DetailRow[] = [
    plainRow('transactionId', localizedKey('detail.row.transactionId'), shortId(tx.id, 8)),
    plainRow('type', localizedKey('detail.row.type'), titleCase(tx.type)),
    textRow('category', localizedKey('detail.row.category'), category),
    textRow('description', localizedKey('detail.row.description'), descriptionText(tx.description)),
  ];
  if (tx.referenceId !== null && tx.referenceId !== '') {
    infoRows.push(plainRow('referenceId', localizedKey('detail.row.referenceId'), shortId(tx.referenceId, 12)));
  }
  if (tx.referenceType !== null && tx.referenceType !== '') {
    infoRows.push(plainRow('referenceType', localizedKey('detail.row.referenceType'), titleCase(tx.referenceType)));
  }

  return {
    hero: {
      iconKey: walletTransactionIconKey(tx.type, tx.referenceType),
      tone,
      direction,
      amountPaise: tx.amountPaise,
      label: transactionTitle(tx.type, tx.referenceType),
      iso: tx.createdAt,
      badge: category,
    },
    sections: [
      { id: 'info', title: localizedKey('detail.section.transactionInfo'), rows: infoRows },
      {
        id: 'dateTime',
        title: localizedKey('detail.section.dateTime'),
        rows: [
          dateRow('date', localizedKey('detail.row.date'), tx.createdAt, 'longDate'),
          dateRow('time', localizedKey('detail.row.time'), tx.createdAt, 'time'),
          dateRow('fullTimestamp', localizedKey('detail.row.fullTimestamp'), tx.createdAt, 'dateTime'),
        ],
      },
      {
        id: 'balance',
        title: localizedKey('wallet.availableBalance'),
        rows: [
          plainRow('balanceBefore', localizedKey('detail.row.balanceBefore'), formatPaise(balanceBeforePaise)),
          plainRow(
            'amount',
            localizedKey(direction === 'in' ? 'wallet.addMoney' : 'bookings.amount'),
            signedAmount(direction, tx.amountPaise),
          ),
          plainRow('balanceAfter', localizedKey('detail.row.balanceAfter'), formatPaise(tx.balanceAfterPaise)),
        ],
      },
      {
        id: 'status',
        title: localizedKey('detail.section.status'),
        rows: [
          statusRow(
            'status',
            localizedKey('detail.row.status'),
            localizedKey('bookings.status.completed'),
            localizedKey('detail.note.walletProcessed'),
            'ok',
          ),
          plainRow('processedBy', localizedKey('detail.row.processedBy'), 'MLock Payment System'),
          plainRow('walletId', localizedKey('detail.row.walletId'), shortId(tx.walletId, 8)),
        ],
      },
    ],
  };
}
