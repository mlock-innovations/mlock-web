'use client';

import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { IoArrowForward, IoCashOutline, IoCheckmark, IoFlagOutline, IoHourglassOutline, IoTimeOutline, IoWalletOutline } from 'react-icons/io5';
import type { IconType } from 'react-icons';
import { CONFIRM_MAX_POLLS, CONFIRM_POLL_MS, confirmedPhase } from '@/lib/bookings/confirmed-state';
import type { ConfirmedPhase } from '@/lib/bookings/confirmed-state';
import { detailDateTime, detailLocale } from '@/lib/bookings/detail-dates';
import { durationWords } from '@/lib/bookings/duration-words';
import { ACTIVE_BOOKING_KEY, BOOKING_HISTORY_KEY, BOOKING_TIMELINE_PREFIX } from '@/lib/bookings/query-keys';
import { useConfirmedBooking, useElapsed } from '@/lib/bookings/use-confirmed-booking';
import { formatPaise } from '@/lib/money-flow/format-paise';

const CIRCLE_COLOR: Record<ConfirmedPhase, string> = { settling: 'bg-blue-600', stalled: 'bg-amber-600', settled: 'bg-green-600' };
const DASH = '—';

interface ConfirmedScreenProps {
  bookingId: string;
}

function Row({ Icon, label, value, last = false, highlight = false }: { Icon: IconType; label: string; value: string; last?: boolean; highlight?: boolean }) {
  return (
    <div className={`flex items-center justify-between py-3.5 ${last ? '' : 'border-b border-slate-100'}`}>
      <div className="flex items-center gap-2.5">
        <Icon size={16} color="#64748b" aria-hidden="true" />
        <span className="text-[13px] font-medium text-slate-500">{label}</span>
      </div>
      <span className={`max-w-[60%] text-right ${highlight ? 'text-lg font-extrabold text-green-600' : 'text-[13px] font-semibold text-slate-900'}`}>{value}</span>
    </div>
  );
}

/** The page after paying: waits for the server to confirm, says honestly where things stand, then shows the receipt. */
export function ConfirmedScreen({ bookingId }: ConfirmedScreenProps) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const query = useConfirmedBooking(bookingId);
  const windowElapsed = useElapsed(CONFIRM_MAX_POLLS * CONFIRM_POLL_MS);
  const booking = query.data?.booking ?? null;
  const phase = confirmedPhase(booking?.status ?? null, windowElapsed);

  // A link without a booking cannot show anything true, so go to the bookings page instead of claiming success.
  useEffect(() => {
    if (bookingId === '') router.replace('/bookings');
  }, [bookingId, router]);

  // Once the booking is confirmed, the Bookings page must not show an older answer.
  useEffect(() => {
    if (phase !== 'settled') return;
    void queryClient.invalidateQueries({ queryKey: ACTIVE_BOOKING_KEY });
    void queryClient.invalidateQueries({ queryKey: BOOKING_HISTORY_KEY });
    void queryClient.invalidateQueries({ queryKey: BOOKING_TIMELINE_PREFIX });
  }, [phase, queryClient]);

  const locale = detailLocale(i18n.language);
  const title = phase === 'settling' ? t('payment.confirming') : phase === 'stalled' ? t('payment.stillProcessing') : t('payment.success');
  const message = phase === 'settling' ? t('payment.confirmingMsg') : phase === 'stalled' ? t('payment.stillProcessingMsg') : t('payment.bookingActive');
  const words = booking?.durationMinutes === null || booking === null ? null : durationWords(booking.durationMinutes);

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-white">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="flex flex-col items-center bg-green-50 px-6 pb-8 pt-12 text-center">
          <div className={`mb-[18px] flex size-20 items-center justify-center rounded-full ${CIRCLE_COLOR[phase]}`}>
            {phase === 'settling' ? (
              <span className="size-9 animate-spin rounded-full border-[3px] border-white/40 border-t-white" role="status" aria-label={t('payment.confirming')} />
            ) : phase === 'stalled' ? (
              <IoTimeOutline size={40} color="#ffffff" aria-hidden="true" />
            ) : (
              <IoCheckmark size={40} color="#ffffff" aria-hidden="true" />
            )}
          </div>
          <div aria-live="polite" className="max-w-[480px]">
            <h1 className="mb-1.5 text-[22px] font-extrabold text-slate-900">{title}</h1>
            <p className="text-[13.5px] leading-5 text-slate-500">{message}</p>
          </div>
        </div>

        {booking !== null && (
          <div className="mx-auto w-full max-w-[480px] px-5 pt-2">
            <div className="flex items-center justify-between border-b border-slate-100 py-3.5">
              <span className="text-[12.5px] font-semibold text-slate-400">{t('bookings.invoice')}</span>
              <span className="text-sm font-bold text-slate-900">{booking.invoiceNumber}</span>
            </div>
            <Row Icon={IoTimeOutline} label={t('bookings.start')} value={detailDateTime(booking.scheduledStart, locale) ?? DASH} />
            <Row Icon={IoFlagOutline} label={t('bookings.end')} value={detailDateTime(booking.scheduledEnd, locale) ?? DASH} />
            <Row Icon={IoHourglassOutline} label={t('bookings.duration')} value={words === null ? DASH : t(words.key, words.params)} />
            <Row
              Icon={IoWalletOutline}
              label={t('payment.paymentRow')}
              value={booking.paymentGateway === 'wallet' ? t('bookings.detail.paymentWallet') : t('payment.razorpayName')}
            />
            <Row Icon={IoCashOutline} label={t('bookings.amount')} value={formatPaise(booking.finalAmountPaise)} last highlight />
          </div>
        )}
      </div>

      <div className="shrink-0 border-t border-slate-100 bg-white px-5 pb-6 pt-3.5">
        <button
          type="button"
          onClick={() => router.push('/bookings')}
          className="mx-auto flex w-full max-w-[480px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-900 py-3.5 text-[14.5px] font-bold text-white"
        >
          {t('payment.continue')}
          <IoArrowForward size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
