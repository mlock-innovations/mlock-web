import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import {
  IoArrowForward,
  IoCardOutline,
  IoCheckmarkCircleOutline,
  IoCloseCircleOutline,
  IoEllipseOutline,
  IoLockClosedOutline,
  IoLockOpenOutline,
  IoLogInOutline,
  IoLogOutOutline,
  IoTimeOutline,
  IoTimerOutline,
} from 'react-icons/io5';
import { eventMetaLine } from '@/lib/bookings/display-text';
import { eventDetail, eventPresentation } from '@/lib/bookings/timeline-events';
import type { DetailPart, EventIcon, EventTone } from '@/lib/bookings/timeline-events';
import type { BookingEvent } from '@/lib/bookings/types';
import { formatPaise } from '@/lib/money-flow/format-paise';

const TONE_COLOR: Record<EventTone, string> = {
  blue: '#2563eb',
  green: '#16a34a',
  red: '#dc2626',
  amber: '#d97706',
  violet: '#7c3aed',
  cyan: '#0891b2',
  slate: '#64748b',
};

/** The outline icons, the same ones the phone app draws inside the coloured dots. */
const ICONS: Record<EventIcon, typeof IoCardOutline> = {
  'check-circle': IoCheckmarkCircleOutline,
  'log-in': IoLogInOutline,
  'log-out': IoLogOutOutline,
  'x-circle': IoCloseCircleOutline,
  timer: IoTimerOutline,
  card: IoCardOutline,
  clock: IoTimeOutline,
  'lock-open': IoLockOpenOutline,
  'lock-closed': IoLockClosedOutline,
  dot: IoEllipseOutline,
};

function detailText(part: DetailPart, t: TFunction): string {
  switch (part.kind) {
    case 'amount':
      return t('bookings.timeline.amount', { amount: formatPaise(part.paise) });
    case 'paid-of':
      return t('bookings.timeline.paidOf', { paid: formatPaise(part.paidPaise), total: formatPaise(part.totalPaise) });
    case 'via':
      return t('bookings.timeline.via', {
        method: part.method === 'wallet' ? t('bookings.timeline.methodWallet') : t('bookings.timeline.methodRazorpay'),
      });
    case 'reference':
      return t('bookings.timeline.reference', { id: part.id });
    case 'invoice':
      return t('bookings.timeline.invoice', { number: part.number });
    case 'reason':
      return t('bookings.timeline.reason', { reason: part.text });
  }
}

/** "Activity timeline": what happened to the booking, oldest first, the newest one highlighted. */
export function TimelineSection({ events }: { events: readonly BookingEvent[] }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language.startsWith('hi') ? 'hi-IN' : 'en-IN';
  return (
    <section className="bg-white px-5 pb-5 pt-4">
      <h2 className="mb-3.5 text-[15px] font-bold text-slate-900">{t('bookings.timeline.title')}</h2>
      {events.length === 0 ? (
        <p className="py-4 text-center text-[13px] text-slate-400">{t('bookings.timeline.empty')}</p>
      ) : (
        <ol>
          {events.map((event, index) => {
            const shown = eventPresentation(event.eventType);
            const color = TONE_COLOR[shown.tone];
            const Icon = ICONS[shown.icon];
            const isLast = index === events.length - 1;
            const label = shown.known ? t(shown.labelKey) : shown.rawLabel;
            const description = shown.known ? t(shown.descriptionKey) : '';
            const detail = eventDetail(event)
              .map((part) => detailText(part, t))
              .join(' · ');
            return (
              <li key={event.id} className="flex gap-3">
                <div className="flex w-[30px] shrink-0 flex-col items-center">
                  <span
                    className="flex size-[30px] items-center justify-center rounded-full"
                    style={isLast ? { backgroundColor: `${color}22` } : undefined}
                  >
                    <span className="flex size-[22px] items-center justify-center rounded-full" style={{ backgroundColor: color }}>
                      <Icon size={12} color="#ffffff" aria-hidden="true" />
                    </span>
                  </span>
                  {!isLast && <span className="my-0.5 min-h-4 w-0.5 flex-1 bg-slate-200" aria-hidden="true" />}
                </div>
                <div className={`min-w-0 flex-1 pt-1 ${isLast ? '' : 'pb-[18px]'}`}>
                  <p className="text-[13.5px] font-bold text-slate-900" style={isLast ? { color } : undefined}>
                    {label}
                  </p>
                  {description !== '' && <p className="mt-0.5 text-xs leading-[18px] text-slate-500">{description}</p>}
                  {detail !== '' && (
                    <p className="mt-2 rounded-[10px] bg-slate-50 px-2.5 py-[7px] text-[11px] font-semibold leading-[17px] text-slate-600">
                      {detail}
                    </p>
                  )}
                  <p className="mt-1.5 text-[11px] text-slate-400">{eventMetaLine(event.createdAt, event.triggeredBy, locale)}</p>
                  {event.fromStatus !== null && event.toStatus !== null && (
                    <p className="mt-1.5 flex items-center gap-1.5">
                      <span className="rounded-[10px] bg-slate-100 px-2 py-0.5 text-[10.5px] font-semibold text-slate-500">
                        {event.fromStatus}
                      </span>
                      <IoArrowForward size={10} color="#94a3b8" aria-hidden="true" />
                      <span className="rounded-[10px] bg-slate-100 px-2 py-0.5 text-[10.5px] font-bold text-slate-900">
                        {event.toStatus}
                      </span>
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
