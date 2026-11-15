import { useTranslation } from 'react-i18next';
import { IoLockClosed } from 'react-icons/io5';
import { formatPaise } from '@/lib/money-flow/format-paise';
import { cn } from '@/lib/utils';

interface PaymentFooterProps {
  /** The amount to pay, or null while it is not known. */
  amountPaise: number | null;
  processing: boolean;
  onPay: () => void;
}

const SAFE_BOTTOM = 'pb-[calc(max(env(safe-area-inset-bottom),12px)+12px)]';

/** The bar pinned to the bottom: the total, and the Pay button, which turns into a spinner while paying. */
export function PaymentFooter({ amountPaise, processing, onPay }: PaymentFooterProps) {
  const { t } = useTranslation();
  const disabled = processing || amountPaise === null;
  return (
    <footer
      className={cn('sticky bottom-0 mt-auto flex items-center justify-between gap-3 border-t border-slate-100 bg-white px-5 pt-3.5', SAFE_BOTTOM)}
    >
      <div className="min-w-0">
        <p className="text-[22px] font-extrabold text-slate-900">{amountPaise !== null ? formatPaise(amountPaise) : '—'}</p>
        <p className="mt-px text-xs text-slate-400">{t('payment.totalToPay')}</p>
      </div>
      <button
        type="button"
        onClick={onPay}
        disabled={disabled}
        aria-busy={processing}
        className={cn(
          'flex min-w-[140px] shrink-0 items-center justify-center gap-2 rounded-xl px-6 py-[13px] text-[14.5px] font-bold text-white',
          disabled ? 'cursor-not-allowed bg-slate-400' : 'cursor-pointer bg-slate-900',
        )}
      >
        {processing ? (
          <span role="status" aria-label={t('common.loading')} className="size-5 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none" />
        ) : (
          <>
            <IoLockClosed size={16} aria-hidden="true" />
            {amountPaise !== null ? t('payment.pay', { amount: formatPaise(amountPaise) }) : t('payment.payNow')}
          </>
        )}
      </button>
    </footer>
  );
}
