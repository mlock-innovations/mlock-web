import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { IoAdd, IoLockOpenOutline } from 'react-icons/io5';
import { PageHeader } from '@/components/layout/PageHeader';
import { BookingHistoryList } from './BookingHistoryList';

interface NoActiveBookingProps {
  /** Where the "Book a Locker" button goes (the home screen with the map). */
  bookHref: string;
}

/** What the Bookings page shows when nothing is active: a short "no active booking" band and the list of past bookings. */
export function NoActiveBooking({ bookHref }: NoActiveBookingProps) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-1 flex-col">
      <PageHeader title={t('bookings.title')} />
      <div className="mx-auto flex w-full max-w-[640px] flex-1 flex-col bg-white">
        <section className="flex items-center gap-3 bg-slate-50 px-5 py-4">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-slate-200">
            <IoLockOpenOutline size={20} color="#64748b" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-bold text-slate-900">{t('bookings.noActive')}</h2>
            <p className="mt-0.5 text-[11.5px] text-slate-400">{t('bookings.noActiveMsg')}</p>
          </div>
          <Link
            href={bookHref}
            className="flex shrink-0 items-center gap-1 rounded-xl bg-slate-900 px-3.5 py-2.5 text-[12.5px] font-bold text-white"
          >
            <IoAdd size={16} aria-hidden="true" />
            {t('bookings.bookLocker')}
          </Link>
        </section>
        <div className="h-2.5 bg-slate-100" aria-hidden="true" />
        <section className="flex flex-1 flex-col bg-white pt-4">
          <h2 className="px-5 pb-1 text-[15px] font-bold text-slate-900">{t('bookings.past')}</h2>
          <div className="px-5">
            <BookingHistoryList />
          </div>
        </section>
      </div>
    </div>
  );
}
