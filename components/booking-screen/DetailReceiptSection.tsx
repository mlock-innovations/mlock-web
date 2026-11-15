import { useTranslation } from 'react-i18next';
import { IoCheckmarkCircle } from 'react-icons/io5';
import { FlatRow } from '@/components/flat/FlatRow';
import { FlatRows } from '@/components/flat/FlatRows';
import { FlatSection } from '@/components/flat/FlatSection';
import { StatusTag } from '@/components/flat/StatusTag';
import type { BookingDetail } from '@/lib/bookings/booking-detail-types';
import { detailDate } from '@/lib/bookings/detail-dates';
import type { DetailLocale } from '@/lib/bookings/detail-dates';
import { formatPaise } from '@/lib/money-flow/format-paise';

interface DetailReceiptSectionProps {
  booking: BookingDetail;
  /** Overtime that was really paid; 0 hides the line. */
  overtimePaise: number;
  totalPaise: number;
  locale: DetailLocale;
}

function Line({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="mb-2.5 flex items-center justify-between">
      <span className="text-[13px] font-medium" style={{ color: color ?? '#64748b' }}>
        {label}
      </span>
      <span className="text-[13px] font-semibold" style={{ color: color ?? '#0f172a' }}>
        {value}
      </span>
    </div>
  );
}

/** What was paid and how. Shown only when a payment really succeeded. */
export function DetailReceiptSection({ booking, overtimePaise, totalPaise, locale }: DetailReceiptSectionProps) {
  const { t } = useTranslation();
  return (
    <FlatSection
      title={t('payment.orderSummary')}
      right={<StatusTag label={t('bookings.paid')} icon={IoCheckmarkCircle} color="#15803d" bg="#f0fdf4" />}
    >
      <Line label={t('bookings.detail.lockerBooking')} value={formatPaise(booking.amountPaise)} />
      {booking.discountPaise > 0 && <Line label={t('bookings.detail.discountApplied')} value={`-${formatPaise(booking.discountPaise)}`} color="#16a34a" />}
      {overtimePaise > 0 && <Line label={t('bookings.overtime')} value={`+${formatPaise(overtimePaise)}`} color="#d97706" />}
      <div className="mb-3 mt-1 h-px bg-slate-200" aria-hidden="true" />
      <div className="mb-2.5 flex items-center justify-between">
        <span className="text-[13.5px] font-bold text-slate-900">{t('bookings.totalPaid')}</span>
        <span className="text-base font-bold text-green-600">{formatPaise(totalPaise)}</span>
      </div>
      <div className="h-2" aria-hidden="true" />
      <FlatRows>
        <FlatRow label={t('payment.title')} value={booking.paymentGateway === 'wallet' ? t('bookings.detail.paymentWallet') : t('bookings.detail.paymentRazorpay')} />
        {booking.walletAmountPaise > 0 && <FlatRow label={t('payment.paidFromWallet')} value={formatPaise(booking.walletAmountPaise)} />}
        <FlatRow label={t('bookings.detail.transactionDate')} value={detailDate(booking.createdAt, locale) ?? '—'} />
        <FlatRow label={t('bookings.invoice')} value={booking.invoiceNumber !== '' ? booking.invoiceNumber : '—'} />
      </FlatRows>
    </FlatSection>
  );
}
