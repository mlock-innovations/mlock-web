import { useTranslation } from 'react-i18next';
import { IoAlertCircleOutline } from 'react-icons/io5';
import { formatPaise } from '@/lib/money-flow/format-paise';
import { formatDuration } from '@/lib/money-flow/pricing/duration-options';

export type TotalStatus = { kind: 'loading' } | { kind: 'error' } | { kind: 'ready'; amountPaise: number };

interface PaymentSummaryProps {
  /** For example "M01 · Medium". */
  lockerLine: string;
  minutes: number;
  total: TotalStatus;
  accent: string;
  onRetry: () => void;
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <span className="text-[13px] text-slate-500">{label}</span>
      <span className="min-w-0 truncate text-[13px] font-semibold text-slate-900">{value}</span>
    </div>
  );
}

/** What is being paid for: the locker, how long, and the total the server worked out. */
export function PaymentSummary({ lockerLine, minutes, total, accent, onRetry }: PaymentSummaryProps) {
  const { t } = useTranslation();
  return (
    <section className="px-5 pb-[18px] pt-5">
      <h2 className="mb-1.5 text-sm font-bold text-slate-900">{t('payment.orderSummary')}</h2>
      <Row label={t('payment.locker')} value={lockerLine} />
      <Row label={t('payment.duration')} value={formatDuration(minutes)} />
      <div className="my-1.5 h-px bg-slate-100" />
      <div className="flex items-center justify-between pt-1.5">
        <span className="text-[15px] font-bold text-slate-900">{t('payment.total')}</span>
        {total.kind === 'ready' && (
          <span className="text-[22px] font-extrabold" style={{ color: accent }}>
            {formatPaise(total.amountPaise)}
          </span>
        )}
        {total.kind === 'loading' && (
          <span
            role="status"
            aria-label={t('common.loading')}
            className="size-5 animate-spin rounded-full border-2 border-slate-200 motion-reduce:animate-none"
            style={{ borderTopColor: accent }}
          />
        )}
      </div>
      {total.kind === 'error' && (
        <div className="flex items-center gap-2.5 pt-2" role="alert">
          <IoAlertCircleOutline size={16} color="#94a3b8" aria-hidden="true" />
          <span className="text-[13px] text-slate-400">{t('duration.priceError')}</span>
          <button type="button" onClick={onRetry} className="cursor-pointer text-[13px] font-bold" style={{ color: accent }}>
            {t('common.retry')}
          </button>
        </div>
      )}
    </section>
  );
}
