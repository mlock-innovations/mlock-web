'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IoChevronDown, IoChevronUp, IoLockOpenOutline, IoTimeOutline } from 'react-icons/io5';
import { FlatSection } from '@/components/flat/FlatSection';
import { detailDateTime } from '@/lib/bookings/detail-dates';
import type { DetailLocale } from '@/lib/bookings/detail-dates';
import { formatPaise } from '@/lib/money';
import type { DuesHistoryRow } from '@/lib/money-flow/dues/history-rows';
import { dueRemainingPaise } from '@/lib/money-flow/dues/pay-options';
import type { Due, DuePayment, WalletCharge } from '@/lib/money-flow/dues/types';
import { chargeReasonKey, isDoorReason, walletChargeReason } from '@/lib/money-flow/labels/charge-reason';

interface DuesHistoryProps {
  /** Built by buildDuesHistoryRows: newest first, with day headings. */
  rows: readonly DuesHistoryRow[];
  locale: DetailLocale;
}

/** "09:55 am", or nothing when the time cannot be read. */
function clockTime(iso: string, locale: DetailLocale): string | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', hour12: true });
}

function Chip({ paid, label }: { paid: boolean; label: string }) {
  return (
    <span className={`rounded-lg px-2 py-0.5 text-[10.5px] font-bold ${paid ? 'bg-green-50 text-green-600' : 'bg-slate-100 text-slate-500'}`}>{label}</span>
  );
}

function RowIcon({ reason, tone }: { reason: string; tone: 'green' | 'grey' }) {
  const Icon = isDoorReason(reason) ? IoLockOpenOutline : IoTimeOutline;
  return (
    <span className={`flex size-9 shrink-0 items-center justify-center rounded-[11px] ${tone === 'green' ? 'bg-green-50' : 'bg-slate-100'}`}>
      <Icon size={17} color={tone === 'green' ? '#16a34a' : '#64748b'} aria-hidden="true" />
    </span>
  );
}

function WalletChargeRow({ charge, locale }: { charge: WalletCharge; locale: DetailLocale }) {
  const { t } = useTranslation();
  const reason = walletChargeReason(charge.referenceType);
  const time = clockTime(charge.createdAt, locale);
  const line = [charge.invoiceNumber ?? t('dues.bookingFallback'), time, t('dues.methodWallet')].filter((part) => part !== null).join(' · ');
  return (
    <div className="flex items-center gap-3 py-[11px]">
      <RowIcon reason={reason} tone="green" />
      <div className="min-w-0 flex-1">
        <p className="text-[13.5px] font-semibold text-slate-900">{t(chargeReasonKey(reason))}</p>
        <p className="mt-0.5 truncate text-[11.5px] text-slate-400">{line}</p>
      </div>
      <div className="flex flex-col items-end gap-1">
        <span className="text-[13.5px] font-bold text-slate-900">{formatPaise(charge.amountPaise)}</span>
        <Chip paid label={t('dues.chipPaid')} />
      </div>
    </div>
  );
}

function PaymentLine({ payment, locale }: { payment: DuePayment; locale: DetailLocale }) {
  const { t } = useTranslation();
  const method =
    payment.paymentMethod === 'wallet' ? t('dues.methodWallet') : payment.paymentMethod === 'razorpay' ? t('dues.methodRazorpay') : t('dues.methodOther');
  const date = detailDateTime(payment.createdAt, locale) ?? '';
  // With no readable date the line would end in a dangling " · ", so that is trimmed off.
  const text = t('dues.paymentVia', { amount: formatPaise(payment.amountPaise), method, date }).replace(/\s*·\s*$/, '');
  return <p className="text-[11.5px] leading-4 text-slate-500">{text}</p>;
}

function DueRow({ due, locale, open, onToggle }: { due: Due; locale: DetailLocale; open: boolean; onToggle: () => void }) {
  const { t } = useTranslation();
  const paid = due.status === 'cleared';
  const time = clockTime(due.createdAt, locale);
  const line = [due.invoiceNumber, time].filter((part) => part !== null).join(' · ');
  const clearedOn = due.clearedAt === null ? null : detailDateTime(due.clearedAt, locale);
  const summary = paid
    ? clearedOn === null
      ? t('dues.paidInFull')
      : t('dues.paidInFullOn', { date: clearedOn })
    : t('dues.waivedDetail', { amount: formatPaise(dueRemainingPaise(due)) });
  return (
    <div>
      <button type="button" aria-expanded={open} onClick={onToggle} className="flex w-full cursor-pointer items-center gap-3 py-[11px] text-left">
        <RowIcon reason={due.reason} tone={paid ? 'green' : 'grey'} />
        <div className="min-w-0 flex-1">
          <p className="text-[13.5px] font-semibold text-slate-900">{t(chargeReasonKey(due.reason))}</p>
          <p className="mt-0.5 truncate text-[11.5px] text-slate-400">{line}</p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className="text-[13.5px] font-bold text-slate-900">{formatPaise(due.totalDuePaise)}</span>
          <Chip paid={paid} label={paid ? t('dues.chipPaid') : t('dues.chipWaived')} />
        </div>
      </button>
      {open && (
        <div className="ml-12 flex flex-col gap-[3px] pb-2.5">
          <p className="text-[11.5px] leading-4 text-slate-500">{summary}</p>
          {due.payments.map((payment) => (
            <PaymentLine key={payment.id} payment={payment} locale={locale} />
          ))}
        </div>
      )}
    </div>
  );
}

/** The "Previous charges" list: cleared, waived and wallet-paid charges, collapsible, each paid or waived one openable. */
export function DuesHistory({ rows, locale }: DuesHistoryProps) {
  const { t } = useTranslation();
  const [shown, setShown] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);
  const count = rows.filter((row) => row.kind !== 'header').length;
  if (count === 0) return null;

  return (
    <FlatSection>
      <button
        type="button"
        aria-expanded={shown}
        onClick={() => setShown((value) => !value)}
        className="flex w-full cursor-pointer items-center justify-between"
      >
        <span className="text-[15px] font-bold text-slate-900">{t('dues.previousCharges')}</span>
        <span className="flex items-center gap-1.5">
          <span className="text-[12.5px] font-semibold text-slate-400">{count}</span>
          {shown ? <IoChevronUp size={18} color="#94a3b8" aria-hidden="true" /> : <IoChevronDown size={18} color="#94a3b8" aria-hidden="true" />}
        </span>
      </button>

      {shown &&
        rows.map((row, index) => {
          if (row.kind === 'header') {
            return (
              <p key={row.key} className="pb-1 pt-3.5 text-xs font-bold text-slate-400">
                {row.label}
              </p>
            );
          }
          const previous = rows[index - 1];
          const divider = previous !== undefined && previous.kind !== 'header';
          return (
            <div key={row.key}>
              {divider && <div aria-hidden="true" className="ml-12 h-px bg-slate-100" />}
              {row.kind === 'wallet' ? (
                <WalletChargeRow charge={row.charge} locale={locale} />
              ) : (
                <DueRow due={row.due} locale={locale} open={openId === row.due.id} onToggle={() => setOpenId(openId === row.due.id ? null : row.due.id)} />
              )}
            </div>
          );
        })}
    </FlatSection>
  );
}
