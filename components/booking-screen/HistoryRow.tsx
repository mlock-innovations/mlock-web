import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { IoCheckmark, IoClose, IoTimeOutline } from 'react-icons/io5';
import { historyRowFacts } from '@/lib/bookings/history-rows';
import type { HistoryTone } from '@/lib/bookings/history-rows';
import type { HistoryBooking } from '@/lib/bookings/history-types';
import { formatPaise } from '@/lib/money-flow/format-paise';

const TONE_COLORS: Record<HistoryTone, { color: string; background: string }> = {
  good: { color: '#16a34a', background: '#f0fdf4' },
  bad: { color: '#dc2626', background: '#fef2f2' },
  info: { color: '#2563eb', background: '#eff6ff' },
  warn: { color: '#d97706', background: '#fffbeb' },
  pending: { color: '#64748b', background: '#f8fafc' },
  neutral: { color: '#64748b', background: '#f8fafc' },
};

const ICONS = { check: IoCheckmark, close: IoClose, clock: IoTimeOutline } as const;

interface HistoryRowProps {
  booking: HistoryBooking;
  /** True when the row above is also a booking: a thin line then separates the two. */
  separated: boolean;
}

/** One past booking: a coloured status icon, the invoice number, how long and how it was paid, then the amount and status. */
export function HistoryRow({ booking, separated }: HistoryRowProps) {
  const { t } = useTranslation();
  const facts = historyRowFacts(booking);
  const colors = TONE_COLORS[facts.tone];
  const Icon = ICONS[facts.icon];
  const parts: string[] = [];
  if (booking.durationMinutes !== null) parts.push(t('bookings.durationMinutes', { minutes: booking.durationMinutes }));
  if (facts.method !== null) parts.push(t(facts.method === 'wallet' ? 'bookings.methodWallet' : 'bookings.methodRazorpay'));
  const statusText = facts.statusLabelKey === null ? booking.status : t(facts.statusLabelKey);

  return (
    <div>
      {separated && <div className="ml-14 h-px bg-slate-100" aria-hidden="true" />}
      <Link href={`/bookings/${encodeURIComponent(booking.id)}`} className="flex items-center gap-3.5 py-[15px]">
        <span
          className="flex size-[42px] shrink-0 items-center justify-center rounded-[13px]"
          style={{ backgroundColor: colors.background }}
        >
          <Icon size={20} color={colors.color} aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14.5px] font-bold text-slate-900">{booking.invoiceNumber}</span>
          <span className="mt-[3px] block truncate text-[12.5px] text-slate-400">{parts.join(' · ')}</span>
        </span>
        <span className="flex shrink-0 flex-col items-end gap-0.5">
          {facts.showAmount && booking.amountPaise !== null && (
            <span className="text-[14.5px] font-bold text-slate-900">{formatPaise(booking.amountPaise)}</span>
          )}
          <span className="text-[11.5px] font-bold" style={{ color: colors.color }}>
            {statusText}
          </span>
        </span>
      </Link>
    </div>
  );
}
