import { useTranslation } from 'react-i18next';
import { IoArrowForward } from 'react-icons/io5';
import { cn } from '@/lib/utils';

interface BookingBarProps {
  /** Lockers free right now, or null while unknown. */
  available: number | null;
  /** The words on the button (already translated). */
  label: string;
  disabled: boolean;
  onPress: () => void;
}

/** The bar pinned to the bottom of the screen with the free-locker count and the Book Now button. */
export function BookingBar({ available, label, disabled, onPress }: BookingBarProps) {
  const { t } = useTranslation();
  return (
    <div className="fixed inset-x-0 bottom-[72px] z-30 flex items-center justify-between gap-3 border-t border-slate-100 bg-white px-5 pb-6 pt-4 shadow-[0_-4px_12px_rgba(0,0,0,0.06)] md:bottom-0 md:pl-[280px]">
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-bold text-slate-900">
          {available === null ? t('station.checking') : t('station.lockersAvailable', { available })}
        </p>
        <p className="mt-0.5 text-xs text-slate-400">{t('station.selectSize')}</p>
      </div>
      <button
        type="button"
        onClick={onPress}
        disabled={disabled}
        className={cn(
          'flex shrink-0 items-center gap-2 rounded-2xl px-6 py-3.5 text-[15px] font-bold text-white',
          disabled ? 'cursor-not-allowed bg-slate-400' : 'cursor-pointer bg-slate-900',
        )}
      >
        {label}
        <IoArrowForward size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
