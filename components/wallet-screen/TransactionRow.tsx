'use client';

import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { IoCardOutline, IoWalletOutline } from 'react-icons/io5';
import { dateLocale } from '@/lib/dates/date-locale';
import { formatDateTime } from '@/lib/dates/format-date-time';
import { useResolveText } from '@/lib/i18n/use-resolve-text';
import { formatPaise } from '@/lib/money-flow/format-paise';
import { describeHistoryItem } from '@/lib/money-flow/history/history-row';
import type { HistoryItem } from '@/lib/money-flow/history/types';
import { TRANSACTION_ICONS } from './transaction-icons';

/**
 * One line of the wallet history, drawn like the phone app's: a picture for what the money was for, the title,
 * the date, a short description, where the money came from, and on the right the amount with the balance after
 * it (or the status for a payment that did not touch the wallet). The whole row opens the detail page.
 */
export function TransactionRow({ item }: { item: HistoryItem }) {
  const { t, i18n } = useTranslation();
  const resolve = useResolveText();
  const row = describeHistoryItem(item);
  const incoming = row.direction === 'in';
  const Icon = TRANSACTION_ICONS[row.iconKey];
  const BadgeIcon = row.badge.kind === 'wallet' ? IoWalletOutline : IoCardOutline;
  const href = `/wallet/${encodeURIComponent(item.data.id)}?source=${item.source}`;

  return (
    <div>
      <Link
        href={href}
        className="flex items-center gap-3.5 rounded-lg py-3 outline-none focus-visible:ring-2 focus-visible:ring-slate-300"
      >
        <span
          className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${incoming ? 'bg-green-50' : 'bg-red-50'}`}
        >
          <Icon size={18} className={incoming ? 'text-green-600' : 'text-red-600'} aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="mb-[3px] block text-sm font-bold text-slate-900">{resolve(row.title)}</span>
          <span className="block text-xs font-medium text-slate-400">
            {formatDateTime(row.createdAt, dateLocale(i18n.language))}
          </span>
          {row.subtitle !== null && (
            <span className="mt-px block truncate text-[11px] font-medium text-slate-600">{resolve(row.subtitle)}</span>
          )}
          <span
            className={`mt-[3px] flex items-center gap-[3px] text-[10px] font-semibold ${row.badge.kind === 'wallet' ? 'text-slate-500' : 'text-orange-700'}`}
          >
            <BadgeIcon size={9} aria-hidden="true" />
            <span>{resolve(row.badge.label)}</span>
          </span>
        </span>
        <span className="flex shrink-0 flex-col items-end">
          <span className={`text-[15px] font-extrabold ${incoming ? 'text-green-600' : 'text-red-600'}`}>
            {incoming ? '+' : '-'}
            {formatPaise(row.amountPaise)}
          </span>
          {row.trailing.kind === 'balance' ? (
            <span className="mt-0.5 text-[11px] text-slate-400">
              {t('wallet.tx.balanceShort', { amount: formatPaise(row.trailing.balancePaise) })}
            </span>
          ) : (
            <span className={`mt-0.5 text-[11px] ${row.trailing.failed ? 'text-red-600' : 'text-slate-400'}`}>
              {resolve(row.trailing.text)}
            </span>
          )}
        </span>
      </Link>
      <div className="ml-[54px] h-px bg-slate-100" aria-hidden="true" />
    </div>
  );
}
