import { useTranslation } from 'react-i18next';
import { IoReceiptOutline } from 'react-icons/io5';
import { formatPaise } from '@/lib/money-flow/format-paise';

interface DetailsCardProps {
  amountPaise: number;
  durationMinutes: number;
  invoiceNumber: string;
}

const LABEL = 'mb-1 text-[11px] font-semibold uppercase tracking-[0.4px] text-slate-400';
const VALUE = 'text-[17px] font-extrabold tracking-[-0.3px] text-slate-900';

/** The grey card under the door button: amount, length of the booking, and the invoice number. */
export function DetailsCard({ amountPaise, durationMinutes, invoiceNumber }: DetailsCardProps) {
  const { t } = useTranslation();
  return (
    <div className="mt-3.5 rounded-2xl border border-[#eef2f6] bg-slate-50 px-2 pb-2.5 pt-3">
      <div className="flex items-center">
        <div className="flex flex-1 flex-col items-center">
          <p className={LABEL}>{t('bookings.amount')}</p>
          <p className={VALUE}>{formatPaise(amountPaise)}</p>
        </div>
        <div className="h-[30px] w-px bg-slate-200" aria-hidden="true" />
        <div className="flex flex-1 flex-col items-center">
          <p className={LABEL}>{t('bookings.duration')}</p>
          <p className={VALUE}>{t('bookings.durationMinutes', { minutes: durationMinutes })}</p>
        </div>
      </div>
      <div className="mx-2 mb-2 mt-2.5 h-px bg-[#e8edf3]" aria-hidden="true" />
      <div className="flex items-center justify-center gap-1.5 px-2">
        <IoReceiptOutline size={13} color="#94a3b8" aria-hidden="true" />
        <p className="min-w-0 truncate text-xs font-semibold tracking-[0.3px] text-slate-500">{invoiceNumber}</p>
      </div>
    </div>
  );
}
