'use client';

import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { IoCardOutline, IoTime, IoWalletOutline } from 'react-icons/io5';
import { formatPaise } from '@/lib/money-flow/format-paise';

interface OvertimeSheetProps {
  open: boolean;
  amountPaise: number;
  processing: 'wallet' | 'card' | null;
  onClose: () => void;
  onPayWallet: () => void;
  onPayCard: () => void;
}

const PAY_BUTTON =
  'flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl py-4 text-[15px] font-bold text-white disabled:cursor-not-allowed disabled:opacity-60';

function Spinner() {
  return <span className="size-5 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />;
}

/**
 * Asks the person to pay for the time used beyond their booking, before the door can be opened to check out.
 * Laid out like the phone app's sheet: handle, red clock header, amount card, then the two ways to pay.
 */
export function OvertimeSheet({ open, amountPaise, processing, onClose, onPayWallet, onPayCard }: OvertimeSheetProps) {
  const { t } = useTranslation();
  const busy = processing !== null;

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy, onClose]);

  if (!open) return null;

  return (
    <div className="absolute inset-0 z-30 flex items-end bg-black/60" onClick={busy ? undefined : onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('bookings.overtimePayment')}
        className="mx-auto w-full max-w-[480px] rounded-t-[28px] bg-white px-6 pb-11 shadow-[0_-6px_24px_rgba(0,0,0,0.15)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mx-auto mb-5 mt-3 h-1 w-10 rounded-full bg-slate-200" aria-hidden="true" />

        <div className="mb-5 flex items-center gap-3.5">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-[14px] border border-red-200 bg-red-50">
            <IoTime size={24} color="#dc2626" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-lg font-extrabold text-slate-900">{t('bookings.overtimePayment')}</p>
            <p className="mt-0.5 text-[13px] text-slate-500">{t('bookings.checkout')}</p>
          </div>
        </div>

        <div className="mb-6 flex flex-col items-center rounded-2xl border border-red-200 bg-red-50 p-5 text-center">
          <p className="mb-2 text-[13px] font-semibold text-red-600">{t('bookings.amount')}</p>
          <p className="text-[40px] font-black leading-tight tracking-[-1px] text-red-600" aria-live="polite">{formatPaise(amountPaise)}</p>
          <p className="mt-1.5 text-xs text-red-500">{t('bookings.overtimeNote')}</p>
          <p className="mt-1 text-xs font-semibold text-red-500">{t('bookings.overtimeGrowsNote')}</p>
        </div>

        <p className="mb-3 text-[13px] font-semibold text-slate-500">{t('payment.useWallet')}</p>

        <div className="flex flex-col gap-3">
          <button type="button" onClick={onPayWallet} disabled={busy} aria-busy={busy} className={`${PAY_BUTTON} bg-green-600`}>
            {busy ? (
              <Spinner />
            ) : (
              <>
                <IoWalletOutline size={20} aria-hidden="true" />
                {t('wallet.title')}
              </>
            )}
          </button>
          <button type="button" onClick={onPayCard} disabled={busy} aria-busy={busy} className={`${PAY_BUTTON} bg-slate-900`}>
            {busy ? (
              <Spinner />
            ) : (
              <>
                <IoCardOutline size={20} aria-hidden="true" />
                {t('payment.payNow')}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
