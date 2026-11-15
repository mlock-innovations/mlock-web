'use client';

import { useParams, useRouter } from 'next/navigation';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { IoCloudOfflineOutline, IoLockClosed } from 'react-icons/io5';
import { LockerPickerSheet } from '@/components/stations/locker-picker/LockerPickerSheet';
import { BookingBar } from '@/components/stations/BookingBar';
import { LockersCard } from '@/components/stations/LockersCard';
import { OperatingHoursCard } from '@/components/stations/OperatingHoursCard';
import { SecureNote } from '@/components/stations/SecureNote';
import { StationFloatingHeader } from '@/components/stations/StationFloatingHeader';
import { StationHero } from '@/components/stations/StationHero';
import { StationInfo } from '@/components/stations/StationInfo';
import { StationPageMessage } from '@/components/stations/StationPageMessage';
import { canChooseLocker, isStationOpen } from '@/lib/money-flow/booking-gates/booking-gate';
import { phoneStorageHref } from '@/lib/stations/booking-route';
import { bookButtonKey } from '@/lib/stations/book-button';
import { isNotFound } from '@/lib/stations/is-not-found';
import { useBookNow } from '@/lib/stations/use-book-now';
import { useStationAvailability } from '@/lib/stations/use-station-availability';
import { useStationDetail } from '@/lib/stations/use-station-detail';
import { readWeeklyHours } from '@/lib/stations/weekly-hours';
import { useNow } from '@/lib/use-now';
import { useOutOfView } from '@/lib/use-out-of-view';

const FLOATING_HEADER_AFTER_PX = 120;
const CLOCK_REFRESH_MS = 60_000;

export default function StationDetailPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const params = useParams<{ id: string }>();
  const stationId = params.id;
  const nowMs = useNow(true, CLOCK_REFRESH_MS);
  const now = useMemo(() => new Date(nowMs), [nowMs]);
  const [heroRef, heroOutOfView] = useOutOfView<HTMLDivElement>(FLOATING_HEADER_AFTER_PX);

  const stationQuery = useStationDetail(stationId);
  const availabilityQuery = useStationAvailability(stationId);
  const station = stationQuery.data;
  const book = useBookNow(station, now);

  if (station === undefined) {
    if (stationQuery.isError && isNotFound(stationQuery.error)) {
      return <StationPageMessage icon={IoCloudOfflineOutline} iconColor="#94a3b8" text={t('station.notFound')} />;
    }
    if (stationQuery.isError) {
      return (
        <StationPageMessage
          icon={IoCloudOfflineOutline}
          iconColor="#94a3b8"
          text={t('station.loadError')}
          retryLabel={t('common.retry')}
          onRetry={() => {
            void stationQuery.refetch();
          }}
        />
      );
    }
    return <StationPageMessage icon={IoLockClosed} iconColor="#22c55e" text={t('station.loading')} />;
  }

  const forGate = { status: station.status, operatingHours: station.operatingHours };
  const isOpen = isStationOpen(forGate, now);
  const availability = availabilityQuery.data;
  const totalAvailable = availability?.totalAvailable ?? null;
  const canChoose = canChooseLocker({ station: forGate, totalAvailable, now });

  return (
    <div className="min-h-screen bg-slate-50">
      <StationFloatingHeader title={station.name} visible={heroOutOfView} onBack={() => router.back()} />
      <StationHero station={station} isOpen={isOpen} onBack={() => router.back()} heroRef={heroRef} />

      <div className="mx-auto max-w-[640px] pb-[110px]">
        <StationInfo station={station} />
        <div className="h-2 bg-slate-100" />
        <LockersCard
          availability={availability}
          loading={availabilityQuery.isPending}
          failed={availabilityQuery.isError}
          canChoose={canChoose}
          onPress={book.onBookNow}
          onRetry={() => {
            void availabilityQuery.refetch();
          }}
        />
        <div className="h-2 bg-slate-100" />
        <OperatingHoursCard rows={readWeeklyHours(station.operatingHours, now)} isOpen={isOpen} />
        <div className="h-2 bg-slate-100" />
        <SecureNote />
      </div>

      <BookingBar
        available={totalAvailable}
        label={t(bookButtonKey(station.status, isOpen))}
        disabled={!canChoose}
        onPress={book.onBookNow}
      />

      <LockerPickerSheet
        open={book.pickerOpen}
        onOpenChange={book.setPickerOpen}
        stationId={station.id}
        stationName={station.name}
        onSelect={(locker) => {
          book.setPickerOpen(false);
          router.push(phoneStorageHref(station.id, locker));
        }}
      />
    </div>
  );
}
