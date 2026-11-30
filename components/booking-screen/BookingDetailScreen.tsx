'use client';

import { Fragment } from 'react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { SubPageHeader } from '@/components/layout/SubPageHeader';
import { detailDate, detailLocale } from '@/lib/bookings/detail-dates';
import { shortBookingId, statusLook, wasPaid } from '@/lib/bookings/detail-facts';
import { receiptTotals } from '@/lib/bookings/screen-facts';
import { useBookingDetail } from '@/lib/bookings/use-booking-detail';
import { useLockerSpecs } from '@/lib/bookings/use-locker-specs';
import { useGoBack } from '@/lib/navigation/use-go-back';
import { useStationDetail } from '@/lib/stations/use-station-detail';
import { DetailBookingSection } from './DetailBookingSection';
import { DetailHero } from './DetailHero';
import { DetailLockerSection } from './DetailLockerSection';
import { DetailReceiptSection } from './DetailReceiptSection';
import { DetailStationSection } from './DetailStationSection';
import { TimelineSection } from './TimelineSection';

function Band() {
  return <div className="h-2.5 bg-slate-100" aria-hidden="true" />;
}

/** One past booking in full: what became of it, its timeline, where, which locker, and what was paid. */
export function BookingDetailScreen({ bookingId }: { bookingId: string }) {
  const { t, i18n } = useTranslation();
  const detail = useBookingDetail(bookingId);
  const data = detail.data;
  const station = useStationDetail(data?.booking.stationId ?? '');
  const specs = useLockerSpecs(data?.booking.lockerId ?? '');
  const locale = detailLocale(i18n.language);

  const goBack = useGoBack('/bookings');

  let content: ReactNode;
  if (data === undefined) {
    content =
      detail.isError || bookingId === '' ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
          <p className="text-sm font-semibold text-slate-600">{t('errorState.genericMessage')}</p>
          <button type="button" onClick={() => void detail.refetch()} className="cursor-pointer rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white">
            {t('common.retry')}
          </button>
        </div>
      ) : (
        <div className="flex flex-1 items-center justify-center">
          <span className="size-8 animate-spin rounded-full border-[3px] border-slate-200 border-t-slate-900" role="status" aria-label={t('common.loading')} />
        </div>
      );
  } else {
    const { booking, events } = data;
    const paid = wasPaid(events);
    const look = statusLook(booking.status);
    const totals = receiptTotals(booking.finalAmountPaise, events);
    const stationData = station.data;
    const sections: { key: string; node: ReactNode }[] = [{ key: 'timeline', node: <TimelineSection events={events} /> }];
    if (stationData !== undefined) {
      sections.push({
        key: 'station',
        node: <DetailStationSection name={stationData.name} addressLine1={stationData.addressLine1} area={stationData.area} city={stationData.city} />,
      });
    }
    if (specs.data !== undefined) sections.push({ key: 'locker', node: <DetailLockerSection specs={specs.data} /> });
    if (paid) {
      sections.push({ key: 'details', node: <DetailBookingSection booking={booking} locale={locale} /> });
      sections.push({
        key: 'receipt',
        node: <DetailReceiptSection booking={booking} overtimePaise={totals.overtimePaise} totalPaise={totals.totalPaise} locale={locale} />,
      });
    }
    content = (
      <div className="flex-1 pb-8">
        <DetailHero
          look={look}
          label={look.labelKey === null ? booking.status : t(look.labelKey)}
          reference={paid && booking.invoiceNumber !== '' ? booking.invoiceNumber : t('bookings.detail.bookingRef', { id: shortBookingId(booking.id) })}
          dateText={detailDate(booking.createdAt, locale)}
        />
        {sections.map((section) => (
          <Fragment key={section.key}>
            <Band />
            {section.node}
          </Fragment>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <SubPageHeader title={t('bookings.title')} onBack={goBack} />
      <div className="mx-auto flex w-full max-w-[640px] flex-1 flex-col bg-white">{content}</div>
    </div>
  );
}
