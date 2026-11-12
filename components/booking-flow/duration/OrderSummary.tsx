import { useTranslation } from 'react-i18next';
import { IoAlertCircleOutline } from 'react-icons/io5';
import { formatDuration } from '@/lib/money-flow/pricing/duration-options';
import type { PriceEstimate } from '@/lib/money-flow/pricing/types';
import { formatPaise } from '@/lib/money-flow/format-paise';

type SummaryStatus = { kind: 'loading' } | { kind: 'error' } | { kind: 'ready'; estimate: PriceEstimate };

interface OrderSummaryProps {
  status: SummaryStatus;
  lockerLabel: string;
  /** The length the price is for. */
  minutes: number | null;
  accent: string;
  onRetry: () => void;
}

function Row({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="flex items-center justify-between py-2">
      <span className="text-[13px]" style={{ color: color ?? '#64748b' }}>
        {label}
      </span>
      <span className="text-[13px] font-semibold" style={{ color: color ?? '#0f172a' }}>
        {value}
      </span>
    </div>
  );
}

/** The price breakdown: size, length, base amount, any discount, and what is paid now. */
export function OrderSummary({ status, lockerLabel, minutes, accent, onRetry }: OrderSummaryProps) {
  const { t } = useTranslation();
  return (
    <section className="border-t border-slate-100 px-5 py-[18px]">
      <h2 className="mb-1.5 text-sm font-bold text-slate-900">{t('payment.orderSummary')}</h2>

      {status.kind === 'loading' && (
        <div className="flex items-center gap-2.5 py-2" role="status">
          <span
            className="size-4 animate-spin rounded-full border-2 border-slate-200 motion-reduce:animate-none"
            style={{ borderTopColor: accent }}
          />
          <span className="text-[13px] text-slate-400">{t('common.loading')}</span>
        </div>
      )}

      {status.kind === 'error' && (
        <div className="flex items-center gap-2.5 py-2" role="alert">
          <IoAlertCircleOutline size={16} color="#94a3b8" aria-hidden="true" />
          <span className="text-[13px] text-slate-400">{t('duration.priceError')}</span>
          <button type="button" onClick={onRetry} className="cursor-pointer text-[13px] font-bold" style={{ color: accent }}>
            {t('common.retry')}
          </button>
        </div>
      )}

      {status.kind === 'ready' && (
        <>
          <Row label={t('duration.lockerSize')} value={lockerLabel} />
          {minutes !== null && <Row label={t('duration.durationRow')} value={formatDuration(minutes)} />}
          <Row label={t('duration.baseAmount')} value={formatPaise(status.estimate.baseAmountPaise)} />
          {status.estimate.couponDiscountPaise > 0 && (
            <Row label={t('duration.discount')} value={`-${formatPaise(status.estimate.couponDiscountPaise)}`} color="#16a34a" />
          )}
          <div className="my-1.5 h-px bg-slate-100" />
          <div className="flex items-center justify-between pt-1.5">
            <span className="text-[15px] font-bold text-slate-900">{t('payment.payNow')}</span>
            <span className="text-[22px] font-extrabold" style={{ color: accent }}>
              {formatPaise(status.estimate.totalPaise)}
            </span>
          </div>
        </>
      )}
    </section>
  );
}
