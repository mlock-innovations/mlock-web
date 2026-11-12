import { useTranslation } from 'react-i18next';
import { FlatRow } from '@/components/flat/FlatRow';
import { FlatRows } from '@/components/flat/FlatRows';
import { FlatSection } from '@/components/flat/FlatSection';
import type { BookingDetail } from '@/lib/bookings/booking-detail-types';
import { detailDateTime } from '@/lib/bookings/detail-dates';
import type { DetailLocale } from '@/lib/bookings/detail-dates';
import { actualDurationMinutes, shortBookingId, showsPhoneStored } from '@/lib/bookings/detail-facts';
import { durationWords } from '@/lib/bookings/duration-words';

interface DetailBookingSectionProps {
  booking: BookingDetail;
  locale: DetailLocale;
}

/** The facts of the booking: reference, times, length, and why it was cancelled if it was. Shown only for a paid booking. */
export function DetailBookingSection({ booking, locale }: DetailBookingSectionProps) {
  const { t } = useTranslation();
  const dash = '—';
  const words = (minutes: number): string => {
    const { key, params } = durationWords(minutes);
    return t(key, params);
  };
  const actual = actualDurationMinutes(booking);
  const actualStart = detailDateTime(booking.actualStart, locale);
  const actualEnd = detailDateTime(booking.actualEnd, locale);
  return (
    <FlatSection title={t('bookings.detail.detailsTitle')}>
      <FlatRows>
        <FlatRow label={t('bookings.detail.bookingId')} value={shortBookingId(booking.id)} />
        <FlatRow label={t('bookings.invoice')} value={booking.invoiceNumber !== '' ? booking.invoiceNumber : dash} />
        <FlatRow label={t('bookings.start')} value={detailDateTime(booking.scheduledStart, locale) ?? dash} />
        <FlatRow label={t('bookings.end')} value={detailDateTime(booking.scheduledEnd, locale) ?? dash} />
        <FlatRow label={t('bookings.duration')} value={booking.durationMinutes === null ? dash : words(booking.durationMinutes)} />
        {showsPhoneStored(booking) && <FlatRow label={t('bookings.phoneStored')} value={t('bookings.detail.phoneStoredValue')} />}
        {actualStart !== null && <FlatRow label={t('bookings.detail.actualStart')} value={actualStart} />}
        {actualEnd !== null && <FlatRow label={t('bookings.detail.checkedOutAt')} value={actualEnd} />}
        {actual !== null && (
          <FlatRow label={t('bookings.detail.actualDuration')} value={words(actual)} highlight={booking.durationMinutes !== null && actual > booking.durationMinutes} />
        )}
        {booking.cancellationReason !== null && <FlatRow label={t('bookings.detail.cancellationReason')} value={booking.cancellationReason} />}
        {booking.cancellationReason !== null && (
          <FlatRow label={t('bookings.detail.cancelledBy')} value={booking.cancelledBy ?? t('bookings.detail.cancelledBySystem')} />
        )}
      </FlatRows>
    </FlatSection>
  );
}
