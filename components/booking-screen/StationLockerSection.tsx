import { useTranslation } from 'react-i18next';
import { IoLocation } from 'react-icons/io5';

interface StationLockerSectionProps {
  stationName: string;
  address: string;
  /** The locker's name or number, or null while it loads (a dash is shown). */
  lockerTitle: string | null;
  /** The locker size written for a person ("Medium"), or null (a dash is shown). */
  sizeLabel: string | null;
}

const CELL_LABEL = 'mb-[3px] text-[10.5px] font-semibold uppercase tracking-[0.4px] text-slate-400';
const CELL_VALUE = 'text-[13.5px] font-bold text-slate-900';

/** "Station & locker": where the locker is, and which locker it is. */
export function StationLockerSection({ stationName, address, lockerTitle, sizeLabel }: StationLockerSectionProps) {
  const { t } = useTranslation();
  return (
    <section className="bg-white px-5 py-4">
      <h2 className="mb-3.5 text-[15px] font-bold text-slate-900">{t('bookings.stationAndLocker')}</h2>
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-slate-100">
          <IoLocation size={20} color="#0f172a" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14.5px] font-bold text-slate-900">{stationName}</p>
          <p className="mt-0.5 line-clamp-2 text-xs leading-[18px] text-slate-500">{address}</p>
        </div>
      </div>
      <div className="mt-4 flex items-center rounded-[14px] border border-[#eef2f6] bg-slate-50 py-3">
        <div className="flex flex-1 flex-col items-center">
          <p className={CELL_LABEL}>{t('bookings.locker')}</p>
          <p className={CELL_VALUE}>{lockerTitle ?? '—'}</p>
        </div>
        <div className="h-[30px] w-px bg-slate-200" aria-hidden="true" />
        <div className="flex flex-1 flex-col items-center">
          <p className={CELL_LABEL}>{t('bookings.size')}</p>
          <p className={CELL_VALUE}>{sizeLabel ?? '—'}</p>
        </div>
      </div>
    </section>
  );
}
