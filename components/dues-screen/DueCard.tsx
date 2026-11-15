'use client';

import { useTranslation } from 'react-i18next';
import { IoLockOpenOutline, IoTimeOutline } from 'react-icons/io5';
import { FlatRow } from '@/components/flat/FlatRow';
import { FlatRows } from '@/components/flat/FlatRows';
import { FlatSection } from '@/components/flat/FlatSection';
import { detailDateTime } from '@/lib/bookings/detail-dates';
import type { DetailLocale } from '@/lib/bookings/detail-dates';
import { formatPaise } from '@/lib/money';
import { chargeReasonKey, isDoorReason } from '@/lib/money-flow/labels/charge-reason';
import { dueRemainingPaise, walletPayState } from '@/lib/money-flow/dues/pay-options';
import type { Due } from '@/lib/money-flow/dues/types';
import type { PayBusy } from '@/lib/money-flow/dues/use-pay-due';
import type { WalletBalance } from '@/lib/money-flow/wallet/types';

interface DueCardProps {
  due: Due;
  /** Null until the wallet has loaded. */
  wallet: WalletBalance | null;
  /** The payment running right now, on any charge, or null. While one runs, every pay button is off. */
  busy: PayBusy | null;
  /** True while the server is clearing a charge Razorpay just took payment for. */
  confirming: boolean;
  locale: DetailLocale;
  onPayWallet: (dueId: string) => void;
  onPayRazorpay: (dueId: string) => void;
}

function Spinner({ label, dark }: { label: string; dark: boolean }) {
  return (
    <span
      role="status"
      aria-label={label}
      className={`inline-block size-5 animate-spin rounded-full border-2 ${dark ? 'border-slate-300 border-t-slate-900' : 'border-white/40 border-t-white'}`}
    />
  );
}

/** One charge that still has to be paid: what it is, what is left, and the two ways to pay it. */
export function DueCard({ due, wallet, busy, confirming, locale, onPayWallet, onPayRazorpay }: DueCardProps) {
  const { t } = useTranslation();
  const remainingPaise = dueRemainingPaise(due);
  const amount = formatPaise(remainingPaise);
  const walletState = walletPayState({ remainingPaise, wallet });
  const thisBusy = busy !== null && busy.dueId === due.id;
  const anyBusy = busy !== null;
  const walletOff = walletState.kind !== 'covers' || anyBusy;
  const Icon = isDoorReason(due.reason) ? IoLockOpenOutline : IoTimeOutline;
  const created = detailDateTime(due.createdAt, locale);
  const walletLabel = t('dues.payFromWallet', { amount });
  const razorpayLabel = t('dues.payWithRazorpay', { amount });

  return (
    <FlatSection>
      <div className="mb-1.5 flex items-center gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-[11px] bg-red-50">
          <Icon size={17} color="#dc2626" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[13.5px] font-semibold text-slate-900">{t(chargeReasonKey(due.reason))}</p>
          <p className="mt-0.5 text-[11.5px] text-slate-400">{created === null ? due.invoiceNumber : `${due.invoiceNumber} · ${created}`}</p>
        </div>
      </div>

      <FlatRows>
        <FlatRow label={t('dues.total')} value={formatPaise(due.totalDuePaise)} />
        <FlatRow label={t('dues.paid')} value={formatPaise(due.amountPaidPaise)} valueColor="#16a34a" />
        <FlatRow label={t('dues.remaining')} value={amount} valueColor="#dc2626" />
      </FlatRows>

      <button
        type="button"
        aria-label={walletLabel}
        disabled={walletOff}
        onClick={() => onPayWallet(due.id)}
        className="mt-3.5 flex w-full cursor-pointer items-center justify-center rounded-xl bg-slate-900 py-3.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:bg-slate-400"
      >
        {thisBusy && busy.method === 'wallet' ? <Spinner label={t('common.loading')} dark={false} /> : walletLabel}
      </button>
      {walletState.kind === 'locked' && <p className="mt-2 text-[11.5px] leading-4 text-slate-500">{t('dues.walletLocked')}</p>}
      {walletState.kind === 'short' && (
        <p className="mt-2 text-[11.5px] leading-4 text-slate-500">{t('dues.walletShort', { balance: formatPaise(walletState.balancePaise) })}</p>
      )}

      <button
        type="button"
        aria-label={razorpayLabel}
        disabled={anyBusy}
        onClick={() => onPayRazorpay(due.id)}
        className="mt-2.5 flex w-full cursor-pointer items-center justify-center rounded-xl border-[1.5px] border-slate-900 bg-white py-[13px] text-sm font-bold text-slate-900 disabled:cursor-not-allowed disabled:border-slate-300 disabled:text-slate-400"
      >
        {thisBusy && busy.method === 'razorpay' ? <Spinner label={t('common.loading')} dark /> : razorpayLabel}
      </button>
      {thisBusy && confirming && <p className="mt-2 text-[11.5px] leading-4 text-slate-500">{t('dues.confirming')}</p>}
    </FlatSection>
  );
}
