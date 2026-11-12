import { useTranslation } from 'react-i18next';
import { IoBusinessOutline, IoCallOutline, IoLocationOutline, IoSunnyOutline } from 'react-icons/io5';
import { amenityIcon } from '@/lib/stations/amenities';
import type { StationDetail } from '@/lib/stations/types';
import { amenityIconComponent } from './amenity-icons';
import { InfoPill } from './InfoPill';

/** The station's name, address, and its small tags (indoor or outdoor, phone number, amenities). */
export function StationInfo({ station }: { station: StationDetail }) {
  const { t } = useTranslation();
  return (
    <section className="px-5 py-5">
      <h1 className="mb-2 text-[22px] font-extrabold leading-7 tracking-[-0.5px] text-slate-900">{station.name}</h1>
      <div className="mb-3.5 flex items-start gap-1.5">
        <IoLocationOutline size={14} color="#94a3b8" className="mt-0.5 shrink-0" aria-hidden="true" />
        <p className="flex-1 text-[13px] leading-[19px] text-slate-500">
          {station.addressLine1}
          {station.area ? `, ${station.area}` : ''}
          <br />
          {station.city}, {station.state} — {station.pincode}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <InfoPill icon={station.isIndoor ? IoBusinessOutline : IoSunnyOutline}>
          {station.isIndoor ? t('station.indoor') : t('station.outdoor')}
        </InfoPill>
        {station.contactPhone !== null && station.contactPhone !== '' && (
          <InfoPill icon={IoCallOutline}>{station.contactPhone}</InfoPill>
        )}
        {station.amenities.map((amenity) => (
          <InfoPill key={amenity.code} icon={amenityIconComponent(amenityIcon(amenity.code))}>
            {amenity.displayName}
          </InfoPill>
        ))}
      </div>
    </section>
  );
}
