import { useTranslation } from 'react-i18next';
import { IoLockClosed } from 'react-icons/io5';

interface LockerStripProps {
  lockerNumber: string;
  label: string;
  accent: string;
}

/** The chosen locker at the top of the page: its number, its size, and a small "Available" tag. */
export function LockerStrip({ lockerNumber, label, accent }: LockerStripProps) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center gap-3 bg-slate-50 px-5 py-4">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: accent }}>
        <IoLockClosed size={18} color="#ffffff" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-bold text-slate-900">
          {lockerNumber !== '' ? t('duration.lockerTitle', { number: lockerNumber }) : label}
        </p>
        <p className="mt-px truncate text-xs font-semibold" style={{ color: accent }}>
          {label}
        </p>
      </div>
      <span
        className="flex shrink-0 items-center gap-[5px] rounded-full px-[9px] py-1 text-[11px] font-bold"
        style={{ backgroundColor: `${accent}15`, color: accent }}
      >
        <span className="size-1.5 rounded-full" style={{ backgroundColor: accent }} />
        {t('stationDetail.available')}
      </span>
    </div>
  );
}
