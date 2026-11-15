import { useTranslation } from 'react-i18next';
import { IoArrowForward } from 'react-icons/io5';
import { formatDuration } from '@/lib/money-flow/pricing/duration-options';
import { cn } from '@/lib/utils';

interface DurationFooterProps {
  /** The price to show, already written (for example "₹30"), or null while it is not known. */
  amount: string | null;
  minutes: number | null;
  accent: string;
  disabled: boolean;
  onProceed: () => void;
}

const SAFE_BOTTOM = 'pb-[calc(max(env(safe-area-inset-bottom),12px)+12px)]';

/** The bar pinned to the bottom: the price for the chosen length, and the Proceed button. */
export function DurationFooter({ amount, minutes, accent, disabled, onProceed }: DurationFooterProps) {
  const { t } = useTranslation();
  return (
    <footer
      className={cn('sticky bottom-0 mt-auto flex items-center justify-between gap-3 border-t border-slate-100 bg-white px-5 pt-3.5', SAFE_BOTTOM)}
    >
      <div className="min-w-0">
        <p className="text-[22px] font-extrabold" style={{ color: accent }}>
          {amount ?? '—'}
        </p>
        {minutes !== null && <p className="mt-px text-xs text-slate-400">{t('duration.forDuration', { duration: formatDuration(minutes) })}</p>}
      </div>
      <button
        type="button"
        onClick={onProceed}
        disabled={disabled}
        className={cn(
          'flex shrink-0 items-center gap-2 rounded-xl px-6 py-[13px] text-[14.5px] font-bold text-white',
          disabled ? 'cursor-not-allowed bg-slate-400' : 'cursor-pointer bg-slate-900',
        )}
      >
        {t('stationDetail.proceedToDuration')}
        <IoArrowForward size={16} aria-hidden="true" />
      </button>
    </footer>
  );
}
