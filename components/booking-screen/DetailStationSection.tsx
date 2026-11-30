import { useTranslation } from 'react-i18next';
import { IoLocation } from 'react-icons/io5';
import { FlatSection } from '@/components/flat/FlatSection';

interface DetailStationSectionProps {
  name: string;
  addressLine1: string;
  area: string;
  city: string;
}

/** Which station the locker was in. */
export function DetailStationSection({ name, addressLine1, area, city }: DetailStationSectionProps) {
  const { t } = useTranslation();
  return (
    <FlatSection title={t('bookings.station')}>
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-slate-100">
          <IoLocation size={20} color="#0f172a" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="mb-[3px] text-[14.5px] font-bold text-slate-900">{name}</p>
          <p className="text-[12.5px] leading-[19px] text-slate-500">{addressLine1}</p>
          <p className="text-[12.5px] leading-[19px] text-slate-500">{[area, city].filter((part) => part !== '').join(', ')}</p>
        </div>
      </div>
    </FlatSection>
  );
}
