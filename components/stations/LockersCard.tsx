import { useTranslation } from 'react-i18next';
import { IoChevronForward, IoGridOutline } from 'react-icons/io5';
import type { StationAvailability } from '@/lib/stations/types';
import { cn } from '@/lib/utils';

interface LockersCardProps {
  availability: StationAvailability | undefined;
  loading: boolean;
  failed: boolean;
  /** Whether a locker can be chosen right now (open, active, and at least one free). */
  canChoose: boolean;
  onPress: () => void;
  onRetry: () => void;
}

/** The "Lockers" section: one big button that opens the locker picker, and a small count for each size. */
export function LockersCard({ availability, loading, failed, canChoose, onPress, onRetry }: LockersCardProps) {
  const { t } = useTranslation();
  const title = loading
    ? t('station.checkingAvailability')
    : availability
      ? t('station.lockersFree', { available: availability.totalAvailable, total: availability.totalLockers })
      : t('station.viewLayout');
  const disabled = loading || !canChoose;
  return (
    <section className="px-5 py-5">
      <h2 className="mb-3.5 text-base font-bold text-slate-900">{t('station.lockers')}</h2>
      <button
        type="button"
        onClick={onPress}
        disabled={disabled}
        className={cn(
          'flex w-full items-center justify-between rounded-2xl border-[1.5px] border-slate-200 bg-slate-50 p-4 text-left',
          disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer',
        )}
      >
        <span className="flex flex-1 items-center gap-3.5">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-slate-900">
            <IoGridOutline size={22} color="#ffffff" aria-hidden="true" />
          </span>
          <span>
            <span className="mb-0.5 block text-sm font-bold text-slate-900">{title}</span>
            <span className="block text-xs text-slate-400">{t('station.tapToSee')}</span>
          </span>
        </span>
        <IoChevronForward size={20} color={canChoose ? '#0f172a' : '#94a3b8'} aria-hidden="true" />
      </button>

      {failed && !availability && (
        <p className="mt-3 flex items-center gap-2 text-xs text-slate-500">
          {t('station.availabilityError')}
          <button type="button" onClick={onRetry} className="cursor-pointer font-bold text-slate-900 underline">
            {t('common.retry')}
          </button>
        </p>
      )}

      {availability && availability.sizes.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {availability.sizes.map((size) => (
            <li
              key={size.size}
              className={cn(
                'rounded-full border px-3 py-1.5 text-xs font-semibold',
                size.available === 0
                  ? 'border-slate-200 bg-slate-100 text-slate-400'
                  : 'border-green-300 bg-green-50 text-green-600',
              )}
            >
              {size.displayName}: {size.available}/{size.total}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
