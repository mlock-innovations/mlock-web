import { useTranslation } from 'react-i18next';
import { IoArrowBack, IoConstructOutline, IoLockClosed, IoPauseCircleOutline } from 'react-icons/io5';
import type { StationDetail } from '@/lib/stations/types';
import { PhotoCarousel } from './PhotoCarousel';

interface StationHeroProps {
  station: StationDetail;
  isOpen: boolean;
  onBack: () => void;
  heroRef: (node: HTMLDivElement | null) => void;
}

/** The top of the page: photos (or a placeholder), the back button, and the Open Now / Closed badge. */
export function StationHero({ station, isOpen, onBack, heroRef }: StationHeroProps) {
  const { t } = useTranslation();
  const underMaintenance = station.status === 'maintenance';
  return (
    <div ref={heroRef} className="relative h-[260px] overflow-hidden">
      {station.photos.length > 0 ? (
        <PhotoCarousel photos={station.photos} />
      ) : (
        <div className="flex h-full flex-col items-center justify-center gap-2.5 bg-[#052e16]">
          <IoLockClosed size={56} color="#22c55e" className="opacity-80" aria-hidden="true" />
          <span className="text-sm font-bold text-green-500 opacity-70">{t('station.mlockStation')}</span>
        </div>
      )}

      <button
        type="button"
        onClick={onBack}
        aria-label={t('common.back')}
        className="absolute left-4 top-5 flex size-10 cursor-pointer items-center justify-center rounded-full bg-black/40"
      >
        <IoArrowBack size={20} color="#ffffff" aria-hidden="true" />
      </button>

      <span
        className={`absolute bottom-4 left-4 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-bold text-white ${
          isOpen ? 'bg-green-500' : 'bg-[#ef4444]'
        }`}
      >
        <span className="size-1.5 rounded-full bg-white" />
        {isOpen ? t('station.openNow') : t('station.closed')}
      </span>

      {station.status !== 'active' && (
        <span
          className={`absolute bottom-4 right-4 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-bold text-white ${
            underMaintenance ? 'bg-[#f59e0b]' : 'bg-slate-500'
          }`}
        >
          {underMaintenance ? (
            <IoConstructOutline size={13} aria-hidden="true" />
          ) : (
            <IoPauseCircleOutline size={13} aria-hidden="true" />
          )}
          {underMaintenance ? t('station.underMaintenance') : t('station.inactive')}
        </span>
      )}
    </div>
  );
}
