import { useTranslation } from 'react-i18next';
import { IoArrowForward, IoHandLeftOutline } from 'react-icons/io5';
import type { Locker } from '@/lib/stations/types';

const BAR_PADDING = 'pb-[calc(max(env(safe-area-inset-bottom),12px)+16px)]';

interface SelectionBarProps {
  selected: Locker | null;
  onContinue: (locker: Locker) => void;
}

/** The bar at the bottom of the picker: a hint until a locker is chosen, then the choice and Continue. */
export function SelectionBar({ selected, onContinue }: SelectionBarProps) {
  const { t } = useTranslation();
  if (selected === null) {
    return (
      <div className={`flex items-center justify-center gap-2 border-t border-slate-100 pt-3.5 ${BAR_PADDING}`}>
        <IoHandLeftOutline size={15} color="#94a3b8" aria-hidden="true" />
        <p className="text-[13px] text-slate-400">{t('lockerPicker.hint')}</p>
      </div>
    );
  }
  return (
    <div className={`flex items-center justify-between gap-3 border-t border-slate-100 px-5 pt-3.5 ${BAR_PADDING}`}>
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-[15px] font-black text-white">
          {selected.lockerNumber}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-slate-900">{t('lockerPicker.lockerName', { name: selected.displayName })}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">{t('lockerPicker.tapContinue')}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => onContinue(selected)}
        className="flex shrink-0 cursor-pointer items-center gap-2 rounded-[14px] bg-green-500 px-[22px] py-3.5 text-[15px] font-bold text-white"
      >
        {t('lockerPicker.continue')}
        <IoArrowForward size={15} aria-hidden="true" />
      </button>
    </div>
  );
}
